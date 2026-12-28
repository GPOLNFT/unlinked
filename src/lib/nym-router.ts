import type { LatencyBenchmarkRow, RoutingFlowEntry } from "./types";

export interface EchoComparison {
  serviceName: string;
  verified: boolean;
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
let inFlightConnect: Promise<{ ok: boolean; error?: string }> | null = null;
let pendingMixFetchSetup: Promise<MixFetchFn> | null = null;

export function getMixnetConnectionStatus() {
  return {
    status: mixnetStatus,
    error: lastMixnetError,
  };
}

export async function connectNymMixnet(timeoutMs = 25000): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (typeof window === "undefined") {
    return { ok: false, error: "Nym browser tunnel runs client-side only." };
  }

  if (cachedMixFetch && mixnetStatus === "connected") {
    return { ok: true };
  }

  if (inFlightConnect) {
    return inFlightConnect;
  }

  mixnetStatus = "connecting";
  lastMixnetError = null;

  inFlightConnect = (async () => {
    try {
      const mod = await import("@nymproject/mix-fetch");

      // Check if WASM tunnel is already running from an earlier initialization
      const state = typeof mod.getTunnelState === "function" ? mod.getTunnelState() : null;
      if (state && String(state).toLowerCase().includes("connected")) {
        cachedMixFetch = mod.mixFetch as MixFetchFn;
        mixnetStatus = "connected";
        return { ok: true };
      }

      // Reuse any still-running setup promise so setupMixTunnel is never called twice
      if (!pendingMixFetchSetup) {
        pendingMixFetchSetup = mod.createMixFetch() as Promise<MixFetchFn>;
      }

      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Nym gateway handshake timed out after 25s")),
          timeoutMs
        );
      });

      const fn = await Promise.race([pendingMixFetchSetup, timeoutPromise]);
      if (timer) clearTimeout(timer);
      cachedMixFetch = fn;
      mixnetStatus = "connected";
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to initialize Nym mix-fetch";

      // If WASM tunnel was already initialized, bind directly to mod.mixFetch
      if (message.toLowerCase().includes("already initialised") || message.toLowerCase().includes("already initialized")) {
        try {
          const mod = await import("@nymproject/mix-fetch");
          cachedMixFetch = mod.mixFetch as MixFetchFn;
          mixnetStatus = "connected";
          lastMixnetError = null;
          return { ok: true };
        } catch {
          // fall through to error
        }
      }

      mixnetStatus = "error";
      lastMixnetError = message;
      pendingMixFetchSetup = null;
      return { ok: false, error: message };
    } finally {
      inFlightConnect = null;
    }
  })();

  return inFlightConnect;
}

export async function disconnectNymMixnet(): Promise<void> {
  if (typeof window === "undefined") return;
  cachedMixFetch = null;
  mixnetStatus = "disconnected";
  lastMixnetError = null;
  inFlightConnect = null;
}

/**
 * Executes a fetch request either through Nym Mixnet or Clearnet.
 * Enforces the Bypass Guard: if preferMixnet and strictBypassGuard are true
 * and the tunnel is down/offline/forced-offline, it refuses to fall back to clearnet.
 */
export async function routedFetch(
  url: string,
  init: RequestInit,
  options: {
    flowName: string;
    preferMixnet: boolean;
    strictBypassGuard: boolean;
    skipAutoConnect?: boolean;
    forceOffline?: boolean;
    onLog?: (entry: RoutingFlowEntry) => void;
  }
): Promise<{ response: Response; route: "mixnet" | "clearnet"; latencyMs: number }> {
  const start = performance.now();

  if (options.preferMixnet) {
    const tunnelReady =
      !options.forceOffline && cachedMixFetch && mixnetStatus === "connected";

    if (!tunnelReady) {
      if (options.skipAutoConnect || options.forceOffline) {
        if (options.strictBypassGuard) {
          const latencyMs = Math.round(performance.now() - start);
          options.onLog?.({
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            flowName: options.flowName,
            endpoint: url,
            route: "blocked",
            latencyMs,
            status: "blocked-bypass",
            note: options.forceOffline
              ? "Bypass Guard blocked clearnet fallback during simulated tunnel drop"
              : "Bypass Guard blocked clearnet fallback while Nym tunnel was offline",
          });
          throw new Error(
            "Bypass Guard blocked clearnet fallback: Nym tunnel is offline and Strict Bypass Guard is ON."
          );
        }
      } else {
        const conn = await connectNymMixnet();
        if (!conn.ok && options.strictBypassGuard) {
          const entry: RoutingFlowEntry = {
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            flowName: options.flowName,
            endpoint: url,
            route: "blocked",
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

    if (!options.forceOffline && cachedMixFetch && mixnetStatus === "connected") {
      const controller = new AbortController();
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const res = await Promise.race([
          cachedMixFetch(url, { ...init, signal: controller.signal }).then((r) => {
            if (settled) {
              throw new Error("Ignored late Mixnet response after timeout");
            }
            return r;
          }),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              settled = true;
              controller.abort();
              reject(new Error("Mixnet request timed out after 15s"));
            }, 15000);
          }),
        ]);
        settled = true;
        if (timer) clearTimeout(timer);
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
        settled = true;
        if (timer) clearTimeout(timer);
        controller.abort();
        const msg = err instanceof Error ? err.message : "Mixnet request failed";
        mixnetStatus = "error";
        lastMixnetError = msg;
        if (options.strictBypassGuard) {
          options.onLog?.({
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            flowName: options.flowName,
            endpoint: url,
            route: "blocked",
            latencyMs: Math.round(performance.now() - start),
            status: "blocked-bypass",
            note: `Bypass Guard prevented clearnet leak after mixnet error: ${msg}`,
          });
          throw new Error(`Bypass Guard blocked clearnet fallback: ${msg}`);
        }
      }
    }
  }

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

export interface PrivacyAuditCertificate {
  certificateId: string;
  title: string;
  attestationType: "self-issued-unsigned";
  status: "complete" | "incomplete";
  generatedAt: string;
  strictBypassGuard: boolean;
  mixnetStatus: string;
  clearnetException: string;
  echoResult: EchoComparison | null;
  benchmarks: LatencyBenchmarkRow[];
  entries: RoutingFlowEntry[];
  contentHash: string;
}

/**
 * Deterministic canonical JSON serialization with sorted object keys at every depth.
 */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const sortedKeys = Object.keys(obj).sort();
  const parts = sortedKeys
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`);
  return `{${parts.join(",")}}`;
}

async function computeCertificateHash(
  payload: Omit<PrivacyAuditCertificate, "contentHash">
): Promise<string> {
  const canonical = canonicalStringify(payload);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonical)
  );
  return `0x${Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function isCertificateComplete(
  echo: EchoComparison | null,
  benchmarks: LatencyBenchmarkRow[]
): boolean {
  return Boolean(
    echo?.verified &&
      benchmarks.length >= 3 &&
      benchmarks.every(
        (b) =>
          b.mixnetMs !== null &&
          (b.mixnetVerified ?? b.status === "Both Clearnet & Mixnet Measured")
      )
  );
}

export async function buildPrivacyAuditCertificate(params: {
  entries: RoutingFlowEntry[];
  echo: EchoComparison | null;
  benchmarks: LatencyBenchmarkRow[];
  strictBypassGuard: boolean;
  mixnetStatus: string;
}): Promise<{ certificate: PrivacyAuditCertificate; markdown: string }> {
  const { entries, echo, benchmarks, strictBypassGuard, mixnetStatus } = params;
  const certificateId = crypto.randomUUID();
  const generatedAt = new Date().toISOString();
  const title = "Unlinked - Self-Issued Privacy Audit Certificate";
  const clearnetException =
    "Browser wallet tx broadcast (window.ethereum EIP-1193) uses the user's MetaMask/Rabby RPC provider outside routedFetch. Static Next.js assets load over standard HTTPS.";
  const isComplete = isCertificateComplete(echo, benchmarks);

  const unsignedPayload: Omit<PrivacyAuditCertificate, "contentHash"> = {
    certificateId,
    title,
    attestationType: "self-issued-unsigned",
    status: isComplete ? "complete" : "incomplete",
    generatedAt,
    strictBypassGuard,
    mixnetStatus,
    clearnetException,
    echoResult: echo,
    benchmarks,
    entries,
  };

  const contentHash = await computeCertificateHash(unsignedPayload);
  const certificate: PrivacyAuditCertificate = {
    ...unsignedPayload,
    contentHash,
  };

  const mixnetCount = entries.filter((e) => e.route === "mixnet" && e.status === "ok").length;
  const clearnetCount = entries.filter((e) => e.route === "clearnet").length;
  const blockedCount = entries.filter((e) => e.status === "blocked-bypass").length;

  const lines: string[] = [
    `# ${title}`,
    "",
    `Certificate ID: ${certificateId}`,
    "Attestation Type: Self-Issued Report (Not Independently Attested / Unsigned)",
    `Status: ${certificate.status.toUpperCase()}`,
    `Content Hash (Canonical SHA-256): ${contentHash}`,
    `Generated: ${generatedAt}`,
    `Strict Bypass Guard: ${strictBypassGuard ? "ENABLED (fails closed if mixnet is offline)" : "DISABLED"}`,
    "",
    "## 1. Outbound Flow Coverage & Clearnet Exceptions",
    `- Mixnet-routed requests: ${mixnetCount}`,
    `- Clearnet requests: ${clearnetCount}`,
    `- Bypass attempts blocked: ${blockedCount}`,
    `- Clearnet Exception (Documented): ${clearnetException}`,
    "",
    "## 2. Source IP Comparison (Same Echo Service)",
    echo
      ? `- Service: \`${echo.serviceName}\`\n- Verified Same-Service Match: ${echo.verified ? "YES" : "NO (Incomplete/Failed)"}\n- Clearnet Observed IP: \`${echo.clearnetIp ?? "N/A"}\` (${echo.clearnetLatencyMs ?? "-"} ms)\n- Mixnet Exit IP: \`${echo.mixnetIp ?? "Unavailable"}\` (${echo.mixnetLatencyMs ?? "-"} ms)\n- Note: ${echo.mixnetNote}`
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
    "## 4. Complete Outbound Request Ledger",
    "| Timestamp | Flow | Route | Latency | Status | Note |",
    "|---|---|---|---:|---|---|",
    ...entries.map(
      (e) =>
        `| ${e.timestamp} | ${e.flowName} | ${e.route} | ${e.latencyMs} ms | ${e.status} | ${e.note} |`
    ),
  ];

  return { certificate, markdown: lines.join("\n") };
}

export async function verifyPrivacyAuditCertificate(
  certificate: PrivacyAuditCertificate
): Promise<{ valid: boolean; expectedHash: string; actualHash: string }> {
  const { contentHash, ...unsignedPayload } = certificate;
  const expectedHash = await computeCertificateHash(unsignedPayload);
  return {
    valid: expectedHash === contentHash,
    expectedHash,
    actualHash: contentHash,
  };
}
