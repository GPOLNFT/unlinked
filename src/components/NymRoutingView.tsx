"use client";

import { useRef, useState } from "react";
import {
  Activity,
  Download,
  ExternalLink,
  FileCheck2,
  Globe,
  Link2,
  Loader2,
  Server,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from "lucide-react";
import {
  anchorAuditCertificateOnChain,
  deployAuditRegistry,
} from "@/lib/audit-registry";
import rpcBenchmarkData from "@/lib/rpc-benchmark-data.json";
import {
  buildPrivacyAuditCertificate,
  canonicalStringify,
  isCertificateComplete,
  routedFetch,
  verifyPrivacyAuditCertificate,
  type EchoComparison,
  type PrivacyAuditCertificate,
} from "@/lib/nym-router";
import type { LatencyBenchmarkRow, RoutingFlowEntry } from "@/lib/types";
import { connectInjectedWallet } from "@/lib/wallet";

interface NymRoutingViewProps {
  mixnetEnabled: boolean;
  mixnetStatus: "disconnected" | "connecting" | "connected" | "error";
  mixnetError: string | null;
  strictBypassGuard: boolean;
  onToggleMixnet: () => void;
  onToggleStrictGuard: () => void;
  onSyncMixnetStatus: () => void;
  entries: RoutingFlowEntry[];
  onAddLog: (entry: RoutingFlowEntry) => void;
}

const BENCHMARK_FLOWS = [
  { flowName: "Latest Block Height", method: "eth_blockNumber", params: [] },
  {
    flowName: "Wallet BNB Balance",
    method: "eth_getBalance",
    params: ["0x8894E0a0c962CB723c1976a4421c95949bE2D4E3", "latest"],
  },
  {
    flowName: "Wallet Nonce / Tx Count",
    method: "eth_getTransactionCount",
    params: ["0x8894E0a0c962CB723c1976a4421c95949bE2D4E3", "latest"],
  },
];

export function NymRoutingView({
  mixnetEnabled,
  mixnetStatus,
  mixnetError,
  strictBypassGuard,
  onToggleMixnet,
  onToggleStrictGuard,
  onSyncMixnetStatus,
  entries,
  onAddLog,
}: NymRoutingViewProps) {
  const [echoResult, setEchoResult] = useState<EchoComparison | null>(null);
  const [echoLoading, setEchoLoading] = useState(false);

  const [benchmarks, setBenchmarks] = useState<LatencyBenchmarkRow[]>([]);
  const [benchLoading, setBenchLoading] = useState(false);
  const [bypassSuiteLoading, setBypassSuiteLoading] = useState(false);
  const [runAllStatus, setRunAllStatus] = useState<string | null>(null);
  const [bypassSteps, setBypassSteps] = useState<
    { step: string; passed: boolean; detail: string }[]
  >([]);
  const cachedCertRef = useRef<{
    snapshotKey: string;
    certificate: PrivacyAuditCertificate;
    markdown: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsGridRef = useRef<HTMLDivElement | null>(null);
  const [certVerification, setCertVerification] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);
  const [registryAddress, setRegistryAddress] = useState<string>("");
  const [deployingRegistry, setDeployingRegistry] = useState(false);
  const [anchoring, setAnchoring] = useState(false);
  const [anchorTxHash, setAnchorTxHash] = useState<string | null>(null);
  const [deployTxHash, setDeployTxHash] = useState<string | null>(null);
  const [anchorError, setAnchorError] = useState<string | null>(null);

  const handleDeployRegistry = async () => {
    setDeployingRegistry(true);
    setAnchorError(null);
    setDeployTxHash(null);
    try {
      const from = await connectInjectedWallet();
      const res = await deployAuditRegistry(from);
      setDeployTxHash(res.txHash);
    } catch (err) {
      setAnchorError(
        err instanceof Error ? err.message : "Failed to deploy UnlinkedAuditRegistry on BSC Testnet."
      );
    } finally {
      setDeployingRegistry(false);
    }
  };

  const handleAnchorCertificate = async () => {
    setAnchoring(true);
    setAnchorError(null);
    setAnchorTxHash(null);
    try {
      const from = await connectInjectedWallet();
      const { certificate } = await getOrCreateSnapshotCertificate();
      const res = await anchorAuditCertificateOnChain({
        contractAddress: registryAddress,
        from,
        contentHash: certificate.contentHash,
        certificateId: certificate.certificateId,
        mixnetVerified: certificate.status === "complete",
      });
      setAnchorTxHash(res.txHash);
    } catch (err) {
      setAnchorError(
        err instanceof Error ? err.message : "Failed to anchor certificate hash on BSC Testnet."
      );
    } finally {
      setAnchoring(false);
    }
  };

  const runEchoComparison = async () => {
    setEchoLoading(true);
    const echoUrl = "https://api.ipify.org?format=json";
    const serviceName = "api.ipify.org (Same-Service Echo)";
    try {
      let clearIp: string | null = null;
      let clearnetLatencyMs: number | null = null;
      try {
        const clearStart = performance.now();
        const clearRes = await fetch(echoUrl);
        if (clearRes.ok) {
          const clearJson = (await clearRes.json()) as { ip?: string };
          clearIp = clearJson.ip ?? null;
        }
        clearnetLatencyMs = Math.round(performance.now() - clearStart);
      } catch {
        clearIp = null;
      }

      onAddLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        flowName: `Echo IP Check (Clearnet: ${serviceName})`,
        endpoint: echoUrl,
        route: "clearnet",
        latencyMs: clearnetLatencyMs ?? 0,
        status: clearIp ? "ok" : "error",
        note: clearIp
          ? "Baseline clearnet IP check on api.ipify.org"
          : "Clearnet echo request to api.ipify.org failed (not substituted)",
      });

      let mixnetIp: string | null = null;
      let mixnetLatencyMs: number | null = null;
      let mixnetNote =
        "Enable Nym Mixnet to compare exit node IP on api.ipify.org.";

      if (mixnetEnabled) {
        try {
          const { response, latencyMs } = await routedFetch(
            echoUrl,
            { method: "GET" },
            {
              flowName: `Echo IP Check (Mixnet: ${serviceName})`,
              preferMixnet: true,
              strictBypassGuard: true,
              skipAutoConnect: mixnetStatus !== "connected",
              onLog: onAddLog,
            }
          );
          if (response.ok) {
            const mixJson = (await response.json()) as { ip?: string };
            mixnetIp = mixJson.ip ?? null;
          }
          mixnetLatencyMs = latencyMs;
          mixnetNote =
            clearIp && mixnetIp
              ? clearIp !== mixnetIp
                ? "Verified: Same echo service (api.ipify.org) observed different exit IP over Nym Mixnet."
                : "Unverified: Mixnet leg returned the exact same IP as clearnet."
              : "Incomplete: Mixnet leg responded, but both legs must succeed on the same service to verify.";
        } catch (err) {
          mixnetNote =
            err instanceof Error
              ? err.message
              : "Nym mix-fetch tunnel could not reach api.ipify.org.";
        }
      }

      const verified = Boolean(clearIp && mixnetIp && clearIp !== mixnetIp);
      setEchoResult({
        serviceName,
        verified,
        clearnetIp: clearIp,
        mixnetIp,
        clearnetLatencyMs,
        mixnetLatencyMs,
        checkedAt: new Date().toISOString(),
        mixnetNote,
      });
      onSyncMixnetStatus();
    } finally {
      setEchoLoading(false);
    }
  };

  const runThreeFlowBenchmark = async () => {
    setBenchLoading(true);
    const rpcUrl = "https://bsc-dataseed.binance.org/";
    const rows: LatencyBenchmarkRow[] = [];

    for (const flow of BENCHMARK_FLOWS) {
      let clearnetMs: number | null = null;
      let mixnetMs: number | null = null;
      let mixnetVerified = false;
      let status = "Clearnet OK";

      try {
        const cRes = await routedFetch(
          rpcUrl,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              jsonrpc: "2.0",
              method: flow.method,
              params: flow.params,
              id: 1,
            }),
          },
          {
            flowName: `Benchmark Clearnet: ${flow.flowName}`,
            preferMixnet: false,
            strictBypassGuard: false,
            onLog: onAddLog,
          }
        );
        clearnetMs = cRes.latencyMs;
      } catch {
        status = "Clearnet failed";
      }

      if (mixnetEnabled) {
        try {
          const mRes = await routedFetch(
            rpcUrl,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                jsonrpc: "2.0",
                method: flow.method,
                params: flow.params,
                id: 1,
              }),
            },
            {
              flowName: `Benchmark Mixnet: ${flow.flowName}`,
              preferMixnet: true,
              strictBypassGuard,
              skipAutoConnect: mixnetStatus !== "connected",
              onLog: onAddLog,
            }
          );
          if (mRes.route === "mixnet") {
            mixnetMs = mRes.latencyMs;
            mixnetVerified = true;
            status =
              clearnetMs !== null
                ? "Both Clearnet & Mixnet Measured"
                : "Mixnet Measured (Clearnet Failed)";
          } else {
            mixnetMs = null;
            mixnetVerified = false;
            status = "Clearnet Fallback Only (Mixnet Offline)";
          }
        } catch {
          mixnetMs = null;
          mixnetVerified = false;
          status = "Mixnet offline / blocked by guard";
        }
      } else {
        status = "Clearnet only (Mixnet OFF)";
      }

      rows.push({
        flowName: flow.flowName,
        method: flow.method,
        clearnetMs,
        mixnetMs,
        mixnetVerified,
        status,
      });
    }

    setBenchmarks(rows);
    onSyncMixnetStatus();
    setBenchLoading(false);
  };

  const runBypassSuite = async () => {
    setBypassSuiteLoading(true);
    const rpcUrl = "https://bsc-dataseed.binance.org/";
    const rpcInit: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_blockNumber",
        params: [],
        id: 1,
      }),
    };

    const results: { step: string; passed: boolean; detail: string }[] = [];

    if (mixnetStatus === "connected") {
      try {
        const res = await routedFetch(rpcUrl, rpcInit, {
          flowName: "Bypass Suite Step 1: Live Mixnet RPC",
          preferMixnet: true,
          strictBypassGuard: true,
          onLog: onAddLog,
        });
        results.push({
          step: "1. Live Mixnet Request",
          passed: res.route === "mixnet",
          detail: `Succeeded over Nym Mixnet in ${res.latencyMs} ms`,
        });
      } catch (err) {
        results.push({
          step: "1. Live Mixnet Request",
          passed: false,
          detail: err instanceof Error ? err.message : "Mixnet RPC failed",
        });
      }
    } else {
      results.push({
        step: "1. Live Mixnet Request",
        passed: false,
        detail: "Skipped (Nym Mixnet currently offline; steps 2 & 3 still verified)",
      });
    }

    try {
      await routedFetch(rpcUrl, rpcInit, {
        flowName: "Bypass Suite Step 2: Forced Offline + Strict Guard ON",
        preferMixnet: true,
        strictBypassGuard: true,
        forceOffline: true,
        onLog: onAddLog,
      });
        results.push({
        step: "2. Fail-Closed Block (Simulated Disconnect, Guard ON)",
        passed: false,
        detail: "Unexpected: request was not blocked!",
      });
    } catch {
      results.push({
        step: "2. Fail-Closed Block (Simulated Disconnect, Guard ON)",
        passed: true,
        detail: "Blocked clearnet fallback and logged blocked-bypass",
      });
    }

    try {
      const fb = await routedFetch(rpcUrl, rpcInit, {
        flowName: "Bypass Suite Step 3: Forced Offline + Strict Guard OFF",
        preferMixnet: true,
        strictBypassGuard: false,
        forceOffline: true,
        onLog: onAddLog,
      });
      results.push({
        step: "3. Disabled-Guard Fallback (Strict Guard OFF)",
        passed: fb.route === "clearnet",
        detail: `Clearnet fallback succeeded in ${fb.latencyMs} ms`,
      });
    } catch (err) {
      results.push({
        step: "3. Disabled-Guard Fallback (Strict Guard OFF)",
        passed: false,
        detail: err instanceof Error ? err.message : "Fallback request failed",
      });
    }

    setBypassSteps(results);
    onSyncMixnetStatus();
    setBypassSuiteLoading(false);
  };

  const getOrCreateSnapshotCertificate = async () => {
    const snapshotKey = canonicalStringify({
      entries,
      echo: echoResult,
      benchmarks,
      strictBypassGuard,
      mixnetStatus,
    });

    if (cachedCertRef.current?.snapshotKey === snapshotKey) {
      return cachedCertRef.current;
    }

    const built = await buildPrivacyAuditCertificate({
      entries,
      echo: echoResult,
      benchmarks,
      strictBypassGuard,
      mixnetStatus,
    });
    cachedCertRef.current = {
      snapshotKey,
      ...built,
    };
    return cachedCertRef.current;
  };

  const downloadReport = async (format: "md" | "json") => {
    const { certificate, markdown } = await getOrCreateSnapshotCertificate();
    setCertVerification(null);
    const content =
      format === "md" ? markdown : JSON.stringify(certificate, null, 2);

    const blob = new Blob([content], {
      type: format === "md" ? "text/markdown" : "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `unlinked-privacy-audit-certificate.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleVerifyCertificate = async () => {
    const { certificate } = await getOrCreateSnapshotCertificate();
    const res = await verifyPrivacyAuditCertificate(certificate);
    setCertVerification({
      valid: res.valid,
      message: res.valid
        ? `Canonical SHA-256 Verified (${res.expectedHash.slice(0, 18)}...) - Matches Last Snapshot`
        : "Integrity Mismatch: Certificate payload was modified!",
    });
  };

  const handleUploadVerify = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PrivacyAuditCertificate;
      if (!parsed.certificateId || !parsed.contentHash || !Array.isArray(parsed.entries)) {
        setCertVerification({
          valid: false,
          message: "Invalid certificate JSON structure.",
        });
        return;
      }
      const res = await verifyPrivacyAuditCertificate(parsed);
      setCertVerification({
        valid: res.valid,
        message: res.valid
          ? `Uploaded File Verified (${file.name}): Canonical SHA-256 matches (${res.expectedHash.slice(0, 16)}...)`
          : `Tamper Detected (${file.name}): Expected ${res.expectedHash.slice(0, 14)}..., got ${res.actualHash.slice(0, 14)}...`,
      });
    } catch {
      setCertVerification({
        valid: false,
        message: "Could not parse uploaded JSON certificate.",
      });
    } finally {
      e.target.value = "";
    }
  };

  const hasVerifiedMixnetFlow = entries.some(
    (e) => e.route === "mixnet" && e.status === "ok"
  );
  const pipelineConnecting = mixnetEnabled && mixnetStatus === "connecting";
  const pipelineBlocked =
    mixnetEnabled && mixnetStatus === "error" && strictBypassGuard;
  const pipelineActive = mixnetEnabled && mixnetStatus === "connected";
  const certificateComplete = isCertificateComplete(echoResult, benchmarks);

  return (
    <div className="animate-fade-up space-y-8">
      <section className="rounded-3xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-white/[0.08] dark:bg-[#111214] sm:p-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-600 dark:text-sky-400">
              Connection Privacy &amp; Network Verification
            </p>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-[-0.03em] text-zinc-950 dark:text-white sm:text-3xl">
              Verify how your BNB Chain RPC requests are routed.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
              Your RPC provider may be able to associate blockchain queries with your network connection. Nym Mixnet helps make this association harder. Run live checks and export a verifiable Privacy Audit Certificate.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={runAllStatus !== null}
                onClick={async () => {
                  try {
                    setRunAllStatus("1/3 Running Echo IP...");
                    await runEchoComparison();
                    setRunAllStatus("2/3 Running 3-Flow Benchmark...");
                    await runThreeFlowBenchmark();
                    setRunAllStatus("3/3 Running Bypass Suite...");
                    await runBypassSuite();
                  } finally {
                    setRunAllStatus(null);
                  }
                }}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-zinc-950 transition-all hover:bg-amber-400 active:scale-[0.985] disabled:opacity-60"
              >
                {runAllStatus ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
                {runAllStatus ?? "Verify My Connection"}
              </button>
              <button
                type="button"
                onClick={() => downloadReport("md")}
                className="flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.985] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <Download className="h-4 w-4" />
                Export Audit Certificate (.md)
              </button>
              <button
                type="button"
                onClick={() => downloadReport("json")}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-800 transition-all hover:bg-zinc-50 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
              >
                <Download className="h-4 w-4" />
                Export Certificate (.json)
              </button>
              <button
                type="button"
                onClick={handleVerifyCertificate}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 transition-all hover:bg-emerald-500/20 active:scale-[0.985] dark:text-emerald-300"
              >
                <ShieldCheck className="h-4 w-4" />
                Verify Last JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-medium text-zinc-700 transition-all hover:bg-zinc-50 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
              >
                <FileCheck2 className="h-4 w-4" />
                Verify Uploaded .json
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleUploadVerify}
                className="hidden"
              />
            </div>
            {certVerification && (
              <p
                className={`text-[11px] font-mono ${
                  certVerification.valid
                    ? "text-emerald-600 dark:text-emerald-300"
                    : "text-rose-600 dark:text-rose-300"
                }`}
              >
                {certVerification.message}
              </p>
            )}
            {!certificateComplete && (
              <p className="text-[11px] text-amber-600 dark:text-amber-300">
                {runAllStatus !== null
                  ? "Verification in progress..."
                  : echoResult || benchmarks.length > 0
                    ? mixnetStatus === "connected"
                      ? "Partial checks complete. Click Verify My Connection to complete Echo IP and 3-Flow Mixnet proof."
                      : "Checks ran, but Nym Mixnet was offline. Certificate exports as incomplete until Nym verifies."
                    : "Click Verify My Connection first to populate your certificate."}
              </p>
            )}
            {certificateComplete && (
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
                Complete Audit Certificate ready to export and verify.
              </p>
            )}
          </div>
        </div>

        {/* Live Network-Flow Pipeline Visualization */}
        <div className="mt-6 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-[#08090A]">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              Live Network-Flow Pipeline
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                pipelineConnecting
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : pipelineBlocked
                    ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                    : pipelineActive
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-zinc-200/70 text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  pipelineConnecting
                    ? "animate-pulse bg-amber-500"
                    : pipelineBlocked
                      ? "bg-rose-500"
                      : pipelineActive
                        ? "animate-pulse bg-emerald-500"
                        : "bg-zinc-400"
                }`}
              />
              {pipelineConnecting
                ? "Connecting Nym Gateway..."
                : pipelineBlocked
                  ? "Fail-Closed: Clearnet Blocked"
                  : pipelineActive
                    ? hasVerifiedMixnetFlow
                      ? "Protected via Nym Sphinx Mixnet"
                      : "Tunnel Handshake OK (Run Echo/Scan to Verify)"
                    : "Clearnet Baseline"}
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-4">
            {[
              { title: "1. Browser Client", sub: "Unlinked dApp" },
              {
                title: "2. Sphinx Tunnel",
                sub: pipelineConnecting
                  ? "Handshaking..."
                  : pipelineBlocked
                    ? "Offline (Blocked)"
                    : pipelineActive
                      ? "Encrypted Hops"
                      : "Bypassed (Clearnet)",
              },
              {
                title: "3. Nym Exit Node",
                sub: echoResult?.mixnetIp ?? (pipelineActive ? "Active Exit" : "Offline"),
              },
              {
                title: "4. BNB Chain RPC",
                sub: pipelineBlocked
                  ? "Blocked (No Request)"
                  : pipelineActive
                    ? hasVerifiedMixnetFlow
                      ? "Home IP Hidden for Verified Routed Requests"
                      : "Nym Connected (Awaiting RPC Verification)"
                    : "Direct Clearnet",
              },
            ].map((node, idx) => (
              <div
                key={node.title}
                className={`rounded-xl border p-3 text-xs transition-colors ${
                  pipelineActive
                    ? "border-emerald-500/30 bg-emerald-500/[0.06]"
                    : idx === 1 && pipelineBlocked
                      ? "border-rose-500/30 bg-rose-500/[0.06]"
                      : "border-zinc-200/80 bg-white dark:border-white/[0.06] dark:bg-[#111214]"
                }`}
              >
                <p className="font-semibold text-zinc-950 dark:text-white">
                  {node.title}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {node.sub}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div
          className={`mt-4 grid gap-2.5 rounded-2xl border p-4 text-xs sm:grid-cols-3 ${
            certificateComplete &&
            bypassSteps.length > 0 &&
            bypassSteps.every((s) => s.passed)
              ? "border-emerald-500/25 bg-emerald-500/[0.05]"
              : !echoResult && benchmarks.length === 0 && bypassSteps.length === 0
                ? "border-zinc-200/80 bg-zinc-50/70 dark:border-white/[0.07] dark:bg-[#08090A]"
                : "border-amber-500/25 bg-amber-500/[0.05]"
          }`}
        >
          <div>
            <span className="text-zinc-500 dark:text-zinc-400">Echo IP Result: </span>
            <span className="font-mono font-semibold text-zinc-950 dark:text-white">
              {echoResult
                ? `${echoResult.clearnetIp ?? "-"} vs ${echoResult.mixnetIp ?? "Offline"}`
                : "Not run"}
            </span>
          </div>
          <div>
            <span className="text-zinc-500 dark:text-zinc-400">3-Flow Benchmark: </span>
            <span className="font-mono font-semibold text-zinc-950 dark:text-white">
              {benchmarks.length > 0
                ? `${benchmarks.filter((b) => b.clearnetMs !== null).length}/3 Clearnet · ${benchmarks.filter((b) => b.mixnetMs !== null).length}/3 Mixnet`
                : "Not run"}
            </span>
          </div>
          <div>
            <span className="text-zinc-500 dark:text-zinc-400">Bypass Suite: </span>
            <span className="font-mono font-semibold text-zinc-950 dark:text-white">
              {bypassSteps.length > 0
                ? `${bypassSteps.filter((s) => s.passed).length}/${bypassSteps.length} Passed (Details below ↓)`
                : "Not run"}
            </span>
          </div>
          {!(
            certificateComplete &&
            bypassSteps.length > 0 &&
            bypassSteps.every((s) => s.passed)
          ) && (() => {
            const notes: string[] = [];
            if (!echoResult && benchmarks.length === 0 && bypassSteps.length === 0) {
              notes.push(
                "No verification checks run yet. Click Verify My Connection above to test Echo IP, 3-Flow latency, and Bypass Guard."
              );
            } else {
              if (mixnetStatus === "disconnected") {
                notes.push("Nym Mixnet is currently disabled.");
              } else if (mixnetStatus === "connecting") {
                notes.push("Connecting to Nym Mixnet gateway...");
              } else if (mixnetStatus === "error") {
                notes.push("Nym gateway unreachable on this network (Mixnet evidence not collected).");
              }

              if (
                echoResult &&
                echoResult.clearnetIp &&
                echoResult.mixnetIp &&
                echoResult.clearnetIp === echoResult.mixnetIp
              ) {
                notes.push("Echo IP returned the same IP on both legs (exit IP change not verified).");
              } else if (!certificateComplete) {
                notes.push("Certificate exports as incomplete until Echo IP and 3-Flow both verify over Mixnet.");
              }

              if (bypassSteps.length === 0) {
                notes.push("Bypass Suite not run yet.");
              } else if (!bypassSteps.every((s) => s.passed)) {
                notes.push("One or more Bypass Suite checks did not pass.");
              }
            }

            return (
              <div className="sm:col-span-3 space-y-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                {notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </div>
            );
          })()}
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Nym Mix-Fetch Tunnel
            </span>
            <Activity className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2.5 text-lg font-semibold text-zinc-950 dark:text-white">
            {mixnetEnabled ? `Enabled (${mixnetStatus})` : "Disabled (Clearnet)"}
          </p>
          {mixnetError && (
            <details className="mt-1.5 text-xs text-rose-600 dark:text-rose-300">
              <summary className="cursor-pointer font-medium">
                Nym gateway unreachable (check network/VPN)
              </summary>
              <p className="mt-1 break-all font-mono text-[11px] opacity-80">
                {mixnetError}
              </p>
            </details>
          )}
          <button
            type="button"
            onClick={onToggleMixnet}
            className="mt-4 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-800 transition-all hover:bg-zinc-100 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
          >
            {mixnetEnabled ? "Disable Mixnet Routing" : "Connect Nym Mixnet"}
          </button>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Strict Bypass Guard
            </span>
            <ShieldCheck className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2.5 text-lg font-semibold text-zinc-950 dark:text-white">
            {strictBypassGuard ? "Fail-Closed ON" : "Fallback Allowed"}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {strictBypassGuard
              ? "Fail-Closed: blocks clearnet fallback if Nym is offline."
              : "Smart Fallback: auto-falls back to clearnet if Nym gateway times out."}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={onToggleStrictGuard}
              className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-800 transition-all hover:bg-zinc-100 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
            >
              Toggle Guard
            </button>
            <button
              type="button"
              disabled={bypassSuiteLoading}
              onClick={runBypassSuite}
              className="flex-1 rounded-xl bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-700 transition-all hover:bg-amber-500/25 active:scale-[0.985] disabled:opacity-50 dark:text-amber-300"
            >
              {bypassSuiteLoading ? "Running..." : "Run Bypass Suite"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              Echo IP &amp; 3-Flow Benchmark
            </span>
            <Globe className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Run live checks to compare clearnet vs. Nym mixnet IPs and RPC latency across 3 BNB Chain flows.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={echoLoading}
              onClick={async () => {
                await runEchoComparison();
                resultsGridRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                });
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-sky-500 active:scale-[0.985] disabled:opacity-50 dark:bg-sky-500 dark:text-zinc-950 dark:hover:bg-sky-400"
            >
              {echoLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Globe className="h-3.5 w-3.5" />
              )}
              Echo IP
            </button>
            <button
              type="button"
              disabled={benchLoading}
              onClick={async () => {
                await runThreeFlowBenchmark();
                resultsGridRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                });
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.985] disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              {benchLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              3-Flow Test
            </button>
          </div>
          {(echoResult || benchmarks.length > 0) && (
            <p className="mt-2.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
              {echoResult ? `Echo: ${echoResult.clearnetIp ?? "Err"} vs ${echoResult.mixnetIp ?? "Offline"}` : ""}
              {echoResult && benchmarks.length > 0 ? " | " : ""}
              {benchmarks.length > 0 ? `3-Flow: ${benchmarks.length}/3 Done (below ↓)` : ""}
            </p>
          )}
        </div>
      </div>

      {bypassSteps.length > 0 && (
        <div className="animate-fade-up space-y-2 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-950 dark:text-white">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            Automated 3-Step Bypass Verification Evidence
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {bypassSteps.map((s) => (
              <div
                key={s.step}
                className={`rounded-xl border p-3 text-xs ${
                  s.passed
                    ? "border-emerald-500/30 bg-emerald-500/[0.07]"
                    : "border-amber-500/30 bg-amber-500/[0.07]"
                }`}
              >
                <p className="font-semibold text-zinc-950 dark:text-white">
                  {s.step}
                </p>
                <p className="mt-1 text-zinc-600 dark:text-zinc-300">
                  {s.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div ref={resultsGridRef} className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
            Echo Service Source IP Comparison
          </h2>
          {echoResult ? (
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Same-Service Status ({echoResult.serviceName})
                </span>
                <span
                  className={`font-semibold ${
                    echoResult.verified
                      ? "text-emerald-600 dark:text-emerald-300"
                      : "text-amber-600 dark:text-amber-300"
                  }`}
                >
                  {echoResult.verified ? "Verified" : "Incomplete / Failed"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <span className="text-zinc-500 dark:text-zinc-400">Clearnet Observed IP</span>
                <span className="font-mono font-semibold text-rose-600 dark:text-rose-300">
                  {echoResult.clearnetIp ?? "Failed"} ({echoResult.clearnetLatencyMs ?? "-"} ms)
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <span className="text-zinc-500 dark:text-zinc-400">Nym Mixnet Exit IP</span>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-300">
                  {echoResult.mixnetIp ?? "Not connected / Failed"}
                  {echoResult.mixnetLatencyMs ? ` (${echoResult.mixnetLatencyMs} ms)` : ""}
                </span>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400">{echoResult.mixnetNote}</p>
            </div>
          ) : (
            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
              Click &quot;Echo IP&quot; above to measure clearnet vs. Nym mixnet source IP.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
            3-Flow BNB RPC Latency Comparison
          </h2>
          {benchmarks.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-zinc-200/80 text-zinc-500 dark:border-white/[0.07] dark:text-zinc-400">
                    <th className="pb-2 pr-4 font-medium">Flow</th>
                    <th className="pb-2 pr-4 font-medium">Clearnet</th>
                    <th className="pb-2 pr-4 font-medium">Mixnet</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.05]">
                  {benchmarks.map((b) => (
                    <tr key={b.flowName}>
                      <td className="py-2.5 pr-4 font-medium text-zinc-900 dark:text-white">
                        {b.flowName}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-zinc-600 dark:text-zinc-300">
                        {b.clearnetMs !== null ? `${b.clearnetMs} ms` : "-"}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-emerald-600 dark:text-emerald-300">
                        {b.mixnetMs !== null ? `${b.mixnetMs} ms` : "-"}
                      </td>
                      <td className="py-2.5 text-zinc-500 dark:text-zinc-400">{b.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
              Click &quot;3-Flow Test&quot; above to benchmark block height, balance, and nonce queries on BSC.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
            Live Outbound Flow Ledger ({entries.length})
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Every RPC &amp; API call is logged as Mixnet, Clearnet, or Blocked
          </span>
        </div>

        <div className="mt-4 max-h-64 overflow-y-auto">
          {entries.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No network requests recorded yet. Scan a wallet or run a benchmark to populate the ledger.
            </p>
          ) : (
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-zinc-200/80 text-zinc-500 dark:border-white/[0.07] dark:text-zinc-400">
                  <th className="pb-2 font-medium">Flow</th>
                  <th className="pb-2 font-medium">Route</th>
                  <th className="pb-2 font-medium">Latency</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.05]">
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 font-medium text-zinc-900 dark:text-white">
                      {entry.flowName}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                          entry.route === "mixnet"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : entry.route === "blocked"
                              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                              : "bg-zinc-100 text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-300"
                        }`}
                      >
                        {entry.route}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono text-zinc-600 dark:text-zinc-300">
                      {entry.latencyMs} ms
                    </td>
                    <td className="py-2.5 font-mono text-zinc-600 dark:text-zinc-300">
                      {entry.status}
                    </td>
                    <td className="py-2.5 text-zinc-500 dark:text-zinc-400">{entry.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Advanced: On-Chain BSC Testnet Anchor & Empirical RPC Benchmark */}
      <details className="group rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
              Advanced: BSC Testnet Certificate Anchor &amp; Empirical RPC Benchmark ({rpcBenchmarkData.reachableCount}/{rpcBenchmarkData.totalEndpoints} Reachable)
            </p>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Click to expand optional BSC Testnet anchoring (AuditRegistry.sol) and our 8-endpoint public BNB Chain RPC benchmark.
            </p>
          </div>
          <span className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 group-open:hidden dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200">
            Expand
          </span>
          <span className="hidden rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 group-open:inline-block dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200">
            Collapse
          </span>
        </summary>

        <div className="mt-6 space-y-6 border-t border-zinc-200/80 pt-6 dark:border-white/[0.07]">
          {/* On-Chain BSC Testnet Certificate Anchoring (AuditRegistry.sol) */}
          <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/60 p-6 dark:border-white/[0.08] dark:bg-[#08090A]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
                Anchor Audit Certificate on BSC Testnet (AuditRegistry.sol)
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Anchor the canonical SHA-256 hash of your Privacy Audit Certificate into{" "}
              <span className="font-mono text-zinc-700 dark:text-zinc-300">UnlinkedAuditRegistry</span> on BSC Testnet (Chain ID 97) for immutable timestamping.
            </p>
          </div>
          <button
            type="button"
            disabled={deployingRegistry}
            onClick={handleDeployRegistry}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-all hover:bg-zinc-100 disabled:opacity-60 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
          >
            {deployingRegistry ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Server className="h-3.5 w-3.5" />}
            Deploy Registry (Chain 97)
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={registryAddress}
            onChange={(e) => setRegistryAddress(e.target.value)}
            placeholder="Paste deployed UnlinkedAuditRegistry address (0x...)"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-white dark:placeholder:text-zinc-500"
          />
          <button
            type="button"
            disabled={anchoring || !registryAddress.trim()}
            onClick={handleAnchorCertificate}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-zinc-950 transition-all hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 dark:disabled:bg-white/[0.08] dark:disabled:text-zinc-400"
          >
            {anchoring ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            Anchor Certificate Hash
          </button>
        </div>

        {deployTxHash && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <span>Registry deploy transaction submitted. Copy the contract address from BscScan once confirmed:</span>
            <a
              href={`https://testnet.bscscan.com/tx/${deployTxHash}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono underline"
            >
              {deployTxHash.slice(0, 14)}...
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {anchorTxHash && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <span>Certificate SHA-256 hash anchored on BSC Testnet:</span>
            <a
              href={`https://testnet.bscscan.com/tx/${anchorTxHash}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono underline"
            >
              {anchorTxHash.slice(0, 14)}...
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {anchorError && (
          <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">
            {anchorError}
          </p>
        )}
      </div>

          {/* Empirical BNB Chain RPC Benchmark */}
          <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/60 p-6 dark:border-white/[0.08] dark:bg-[#08090A]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
              Empirical BNB Chain RPC Benchmark ({rpcBenchmarkData.reachableCount}/{rpcBenchmarkData.totalEndpoints} Reachable)
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Measured across {rpcBenchmarkData.totalEndpoints} public BSC RPC endpoints via{" "}
              <span className="font-mono">scripts/benchmark-rpcs.mjs</span>. {rpcBenchmarkData.cloudflareEdgeCount}/{rpcBenchmarkData.reachableCount} reachable endpoints sit behind Cloudflare edge logging.
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-full bg-zinc-100 px-3 py-1 font-mono text-[11px] text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">
            Multi-RPC Failover Active
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-zinc-200/80 text-zinc-500 dark:border-white/[0.07] dark:text-zinc-400">
                <th className="pb-2 font-medium">Endpoint</th>
                <th className="pb-2 font-medium">Median Latency</th>
                <th className="pb-2 font-medium">Reachability</th>
                <th className="pb-2 font-medium">Edge / CDN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.05]">
              {rpcBenchmarkData.results.map((row) => (
                <tr key={row.url}>
                  <td className="py-2.5 font-medium text-zinc-900 dark:text-white">
                    {row.name}
                  </td>
                  <td className="py-2.5 font-mono text-zinc-600 dark:text-zinc-300">
                    {row.medianMs !== null ? `${row.medianMs} ms` : "Unreachable"}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                        row.reachable
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {row.successRate}
                    </span>
                  </td>
                  <td className="py-2.5 text-zinc-500 dark:text-zinc-400">
                    {row.edgeProxy}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </div>
      </details>
    </div>
  );
}
