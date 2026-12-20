import type { LatencyBenchmarkRow, RoutingFlowEntry } from "./types";

export interface EchoComparison {
  clearnetIp: string | null;
  mixnetIp: string | null;
  clearnetLatencyMs: number | null;
  mixnetLatencyMs: number | null;
  checkedAt: string;
  mixnetNote: string;
}

type MixFetchFn = (input: string, init?: RequestInit) => Promise<Response>;

let cachedMixFetch: MixFetchFn | null = null;
let mixnetStatus: "disconnected" | "connecting" | "connected" | "error" = "disconnected";
let lastMixnetError: string | null = null;

export function getMixnetConnectionStatus() {
  return {
    status: mixnetStatus,
    error: lastMixnetError,
  };
}

export async function connectNymMixnet(timeoutMs = 15000): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (typeof window === "undefined") {
    return { ok: false, error: "Nym browser tunnel runs client-side only." };
  }

  if (cachedMixFetch && mixnetStatus === "connected") {
    return { ok: true };
  }

  mixnetStatus = "connecting";
  lastMixnetError = null;

  try {
    const mod = await import("@nymproject/mix-fetch");
    const setupPromise = mod.createMixFetch();
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("Nym gateway handshake timed out after 15s")),
        timeoutMs
      )
    );

    const fn = (await Promise.race([setupPromise, timeoutPromise])) as MixFetchFn;
    cachedMixFetch = fn;
    mixnetStatus = "connected";
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize Nym mix-fetch";
    mixnetStatus = "error";
    lastMixnetError = message;
    cachedMixFetch = null;
    return { ok: false, error: message };
  }
}

export async function disconnectNymMixnet(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const mod = await import("@nymproject/mix-fetch");
    await mod.disconnectMixTunnel();
  } catch {
    // Ignore disconnect errors if tunnel was never opened
  } finally {
    cachedMixFetch = null;
    mixnetStatus = "disconnected";
    lastMixnetError = null;
  }
}

/**
 * Executes a fetch request either through Nym Mixnet or Clearnet.
 * Enforces the Bypass Guard: if requireMixnet is true and the tunnel is down,
 * it refuses to silently fall back to clearnet unless allowFallback is explicitly set.
 */
export async function routedFetch(
  url: string,
  init: RequestInit,
  options: {
    flowName: string;
    preferMixnet: boolean;
    strictBypassGuard: boolean;
    onLog?: (entry: RoutingFlowEntry) => void;
  }
): Promise<{ response: Response; route: "mixnet" | "clearnet"; latencyMs: number }> {
  const start = performance.now();

  if (options.preferMixnet) {
    if (!cachedMixFetch || mixnetStatus !== "connected") {
      const conn = await connectNymMixnet();
      if (!conn.ok) {
        if (options.strictBypassGuard) {
          const entry: RoutingFlowEntry = {
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            flowName: options.flowName,
            endpoint: url,
            route: "mixnet",
            latencyMs: Math.round(performance.now() - start),
            status: "blocked-bypass",
            note: `Bypass Guard blocked clearnet fallback: ${conn.error ?? "Mixnet unavailable"}`,
          };
          options.onLog?.(entry);
          throw new Error(
            `Bypass Guard blocked clearnet fallback (${conn.error ?? "Nym tunnel offline"}). Disable Strict Guard or reconnect Nym.`
          );
        }
      }
    }

    if (cachedMixFetch && mixnetStatus === "connected") {
      try {
        const res = await cachedMixFetch(url, init);
        const latencyMs = Math.round(performance.now() - start);
        options.onLog?.({
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          flowName: options.flowName,
          endpoint: url,
          route: "mixnet",
          latencyMs,
          status: "ok",
          note: "Routed via Nym Mixnet (Sphinx packets)",
        });
        return { response: res, route: "mixnet", latencyMs };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Mixnet request failed";
        if (options.strictBypassGuard) {
          options.onLog?.({
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            flowName: options.flowName,
            endpoint: url,
            route: "mixnet",
            latencyMs: Math.round(performance.now() - start),
            status: "blocked-bypass",
            note: `Bypass Guard prevented clearnet leak after mixnet error: ${msg}`,
          });
          throw new Error(`Bypass Guard blocked clearnet fallback: ${msg}`);
        }
      }
    }
  }

  // Clearnet path (either intentionally selected or fallback when Strict Guard is off)
  const res = await fetch(url, init);
  const latencyMs = Math.round(performance.now() - start);
  options.onLog?.({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    flowName: options.flowName,
    endpoint: url,
    route: "clearnet",
    latencyMs,
    status: options.preferMixnet ? "fallback" : "ok",
    note: options.preferMixnet
      ? "Clearnet fallback (Strict Bypass Guard was disabled)"
      : "Direct clearnet request (Mixnet toggle off)",
  });
  return { response: res, route: "clearnet", latencyMs };
}

export function buildRoutingReportMarkdown(params: {
  entries: RoutingFlowEntry[];
  echo: EchoComparison | null;
  benchmarks: LatencyBenchmarkRow[];
  strictBypassGuard: boolean;
}): string {
  const { entries, echo, benchmarks, strictBypassGuard } = params;
  const mixnetCount = entries.filter((e) => e.route === "mixnet" && e.status === "ok").length;
  const clearnetCount = entries.filter((e) => e.route === "clearnet").length;
  const blockedCount = entries.filter((e) => e.status === "blocked-bypass").length;

  const lines: string[] = [
    "# Unlinked - Nym Mixnet Routing Report",
    "",
    `Generated: ${new Date().toISOString()}`,
    `Strict Bypass Guard: ${strictBypassGuard ? "ENABLED (fails closed if mixnet is offline)" : "DISABLED"}`,
    "",
    "## 1. Outbound Flow Coverage Summary",
    `- Mixnet-routed requests: ${mixnetCount}`,
    `- Clearnet requests: ${clearnetCount}`,
    `- Bypass attempts blocked: ${blockedCount}`,
    "",
    "## 2. Source IP Comparison (Echo Service)",
    echo
      ? `- Clearnet Observed IP: \`${echo.clearnetIp ?? "N/A"}\` (${echo.clearnetLatencyMs ?? "-"} ms)\n- Mixnet Exit IP: \`${echo.mixnetIp ?? "Unavailable"}\` (${echo.mixnetLatencyMs ?? "-"} ms)\n- Note: ${echo.mixnetNote}`
      : "- Echo IP comparison has not been run in this session yet.",
    "",
    "## 3. Three-Flow Latency Comparison (BNB Chain RPC)",
    "| Flow | RPC Method | Clearnet (ms) | Mixnet (ms) | Status |",
    "|---|---|---:|---:|---|",
    ...benchmarks.map(
      (b) =>
        `| ${b.flowName} | \`${b.method}\` | ${b.clearnetMs ?? "-"} | ${b.mixnetMs ?? "-"} | ${b.status} |`
    ),
    "",
    "## 4. Outbound Request Ledger",
    "| Timestamp | Flow | Route | Latency | Status | Note |",
    "|---|---|---|---:|---|---|",
    ...entries
      .slice(0, 40)
      .map(
        (e) =>
          `| ${e.timestamp} | ${e.flowName} | ${e.route} | ${e.latencyMs} ms | ${e.status} | ${e.note} |`
      ),
  ];

  return lines.join("\n");
}
