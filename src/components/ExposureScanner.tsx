"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Landmark,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { ExposureReport } from "@/lib/types";

interface ExposureScannerProps {
  report: ExposureReport | null;
  loading: boolean;
  scanProgress: { label: string; percent: number } | null;
  error: string | null;
  connectedAddress: string | null;
  mixnetEnabled: boolean;
  mixnetStatus: "disconnected" | "connecting" | "connected" | "error";
  strictBypassGuard: boolean;
  onRetryMixnet: () => void;
  onSwitchToClearnet: (addressToScan?: string) => void;
  onOpenSettings: () => void;
  onConnectWallet: () => Promise<string | null>;
  onScanAddress: (address: string) => void;
  onLoadDemo: (key: "whale" | "farmer" | "fresh") => void;
  onProceedToClean: () => void;
}

export function ExposureScanner({
  report,
  loading,
  scanProgress,
  error,
  connectedAddress,
  mixnetEnabled,
  mixnetStatus,
  strictBypassGuard,
  onRetryMixnet,
  onSwitchToClearnet,
  onOpenSettings,
  onConnectWallet,
  onScanAddress,
  onLoadDemo,
  onProceedToClean,
}: ExposureScannerProps) {
  const [inputAddress, setInputAddress] = useState(
    report?.address ?? "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
  );
  const [walletJustConnected, setWalletJustConnected] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputAddress.trim()) return;
    onScanAddress(inputAddress.trim());
  };

  const score = report?.exposureScore ?? 0;
  const ringCircumference = 2 * Math.PI * 34;
  const ringOffset = ringCircumference - (score / 100) * ringCircumference;

  const ringStroke = !report
    ? "#71717a"
    : score >= 75
      ? "#f43f5e"
      : score >= 50
        ? "#f59e0b"
        : "#10b981";

  const scoreColor = !report
    ? "text-zinc-700 dark:text-zinc-300"
    : score >= 75
      ? "text-rose-600 dark:text-rose-400"
      : score >= 50
        ? "text-amber-600 dark:text-amber-400"
        : "text-emerald-600 dark:text-emerald-400";

  return (
    <div className="animate-fade-up space-y-8">
      {/* Hero Audit Surface with Subtle Ambient Glow */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-200/90 bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition-colors duration-200 dark:border-white/[0.08] dark:bg-[#111214] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl dark:bg-amber-400/[0.07]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl dark:bg-emerald-400/[0.05]"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-700 dark:text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              AUDIT MY WALLET
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-zinc-950 dark:text-white sm:text-4xl">
              Understand your wallet privacy. Protect your network connection.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
              Discover what others can learn from your BNB Chain wallet and verify how your RPC requests are routed. No wallet connection or signature required.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setInputAddress("0x742d35Cc6634C0532925a3b844Bc454e4438f44e");
                onLoadDemo("whale");
              }}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-all hover:border-amber-400/60 hover:bg-white active:scale-[0.98] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-amber-400/40 dark:hover:bg-white/[0.06]"
            >
              Scenario Preview: Exposed Whale (87/100)
            </button>
            <button
              type="button"
              onClick={() => {
                setInputAddress("0x4b2190C8E1124f9b7D002A34890e7712C91a2B10");
                onLoadDemo("farmer");
              }}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-all hover:border-rose-400/60 hover:bg-white active:scale-[0.98] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-rose-400/40 dark:hover:bg-white/[0.06]"
            >
              Scenario Preview: Sybil Cluster (92/100)
            </button>
            <button
              type="button"
              onClick={() => {
                setInputAddress("0x9f0271B44a90E112c38d8a1044e20911f8843C11");
                onLoadDemo("fresh");
              }}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-all hover:border-emerald-400/60 hover:bg-white active:scale-[0.98] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-emerald-400/40 dark:hover:bg-white/[0.06]"
            >
              Scenario Preview: Unlinked Wallet (12/100)
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="relative mt-8 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Wallet className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={inputAddress}
              onChange={(e) => setInputAddress(e.target.value)}
              placeholder="Paste your BNB Chain wallet address (0x...)"
              className="w-full rounded-2xl border border-zinc-200 bg-zinc-50/80 py-4 pl-11 pr-4 font-mono text-sm text-zinc-950 placeholder:text-zinc-500 transition-all focus:border-zinc-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-zinc-950/5 dark:border-white/[0.09] dark:bg-[#08090A] dark:text-white dark:placeholder:text-zinc-400 dark:focus:border-white/25 dark:focus:bg-[#08090A] dark:focus:ring-white/5"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-7 py-4 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-zinc-800 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning BSC...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Scan My Wallet
              </>
            )}
          </button>
          <button
            type="button"
            onClick={async () => {
              const addr = await onConnectWallet();
              if (addr) {
                setInputAddress(addr);
                setWalletJustConnected(true);
              }
            }}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-zinc-200 bg-white px-5 py-4 text-sm font-semibold text-zinc-800 shadow-xs transition-all duration-150 hover:bg-zinc-50 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]"
          >
            <Wallet className="h-4 w-4 text-amber-500" />
            {connectedAddress
              ? `${connectedAddress.slice(0, 6)}...${connectedAddress.slice(-4)}`
              : "Connect Wallet"}
          </button>
        </form>

        {walletJustConnected && !loading && (
          <div className="relative mt-3 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            <span>
              Wallet connected (read-only). Nothing is signed or sent. Click <strong>Scan Exposure (Live RPC)</strong> when you are ready.
            </span>
          </div>
        )}

        {loading && scanProgress && (
          <div className="relative mt-4 space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700 dark:text-zinc-200">
                {scanProgress.label}
              </span>
              <span className="font-mono text-zinc-500 dark:text-zinc-400">
                {scanProgress.percent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-300"
                style={{ width: `${scanProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {mixnetEnabled && mixnetStatus === "error" && (
          <div className="relative mt-4 flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-200">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                {strictBypassGuard
                  ? "Nym Mixnet gateway timed out or could not be reached. Strict Bypass Guard will block RPC scans until you retry Nym or switch to Clearnet."
                  : "Nym Mixnet gateway timed out or could not be reached. Smart Fallback is active, so RPC scans will automatically fall back to Clearnet if Mixnet is unavailable."}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onRetryMixnet}
                className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-zinc-950 transition-all hover:bg-amber-400 active:scale-[0.98]"
              >
                Retry Nym
              </button>
              <button
                type="button"
                onClick={() => onSwitchToClearnet(inputAddress.trim())}
                className="rounded-lg border border-amber-500/40 bg-white/70 px-3 py-1.5 font-semibold text-amber-900 transition-all hover:bg-white dark:bg-white/[0.06] dark:text-amber-200 dark:hover:bg-white/[0.12]"
              >
                Scan on Clearnet Now
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="relative mt-4 flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {report && (
        <>
          {/* Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`rounded-full border px-3 py-1 font-medium ${
                  report.dataMode === "demo-sample"
                    ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {report.dataMode === "demo-sample"
                  ? "Simulated Scenario (Offline Preset)"
                  : report.dataMode === "bscscan-live"
                    ? "Live BSC RPC + BscScan"
                    : "Live BSC RPC"}
              </span>
              <span className="rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 font-medium text-zinc-700 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300">
                {report.network === "bsc-mainnet" ? "BSC Mainnet (56)" : "BSC Testnet (97)"}
              </span>
              <span
                className={`rounded-full border px-3 py-1 font-medium ${
                  report.networkProtection === "mixnet-verified" ||
                  (!report.networkProtection && report.scannedViaMixnet)
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : report.networkProtection === "partial-protection"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      : "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300"
                }`}
              >
                {report.networkProtection === "mixnet-verified" ||
                (!report.networkProtection && report.scannedViaMixnet)
                  ? "Mixnet Verified (All RPCs)"
                  : report.networkProtection === "partial-protection"
                    ? "Partial Protection (Mixed Routes)"
                    : "Clearnet RPC"}
              </span>
              <span className="font-mono text-zinc-500 dark:text-zinc-400">
                {report.address}
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                | {report.dataCoverage} | {new Date(report.timestamp).toLocaleTimeString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onProceedToClean}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:bg-emerald-500 active:scale-[0.985] dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              Clean &amp; Unlink This Wallet
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 4 Metric Cards with Circular Exposure Gauge */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  Privacy Exposure Level
                </p>
                <div className="mt-2 flex items-baseline gap-1 tabular-nums">
                  <span className={`font-mono text-3xl font-semibold tracking-tight ${scoreColor}`}>
                    {report.exposureScore}
                  </span>
                  <span className="font-mono text-xs text-zinc-400">/100</span>
                </div>
                <p className="mt-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  Risk: {report.riskLevel}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Indicator based on analyzed public signals, not a guarantee of anonymity.
                </p>
              </div>

              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    strokeWidth="6"
                    className="stroke-zinc-200 dark:stroke-white/[0.08]"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    strokeWidth="6"
                    strokeLinecap="round"
                    stroke={ringStroke}
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <span className="absolute font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  {score}%
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-zinc-300 dark:border-white/[0.08] dark:bg-[#111214] dark:hover:border-white/[0.14]">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  Public Balance Visibility
                </p>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-white/[0.05] dark:text-zinc-300">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 font-mono text-3xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                {report.estimatedUsd !== null
                  ? `$${report.estimatedUsd.toLocaleString("en-US")}`
                  : "Unavailable"}
              </p>
              <p className="mt-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {report.bnbBalance} BNB | Sent Txs (Nonce): {report.txCount}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                Token balances are publicly readable on BNB Chain.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-zinc-300 dark:border-white/[0.08] dark:bg-[#111214] dark:hover:border-white/[0.14]">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  Known Address Connections
                </p>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Landmark className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-base font-semibold text-zinc-950 dark:text-white">
                {report.cexLinks.length > 0
                  ? report.cexLinks[0]
                  : report.dataMode === "live-rpc"
                    ? "Optional History Trace"
                    : "None Detected"}
              </p>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {report.cexLinks.length > 0 ? (
                  `${report.cexLinks.length} exchange deposit/withdrawal trails`
                ) : report.dataMode === "live-rpc" ? (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="font-medium text-amber-600 underline hover:text-amber-500 dark:text-amber-400"
                  >
                    Optional: Add free BscScan key to trace
                  </button>
                ) : (
                  "No direct CEX hot-wallet match found"
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-zinc-300 dark:border-white/[0.08] dark:bg-[#111214] dark:hover:border-white/[0.14]">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                  Activity Pattern Window
                </p>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-base font-semibold text-zinc-950 dark:text-white">
                {report.timezoneInference.utcOffset !== "N/A"
                  ? report.timezoneInference.utcOffset
                  : report.dataMode === "live-rpc"
                    ? "Optional History Trace"
                    : "N/A"}
              </p>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {report.dataMode === "live-rpc" &&
                report.timezoneInference.utcOffset === "N/A" ? (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="font-medium text-sky-600 underline hover:text-sky-500 dark:text-sky-400"
                  >
                    Optional: Add free BscScan key to estimate
                  </button>
                ) : (
                  report.timezoneInference.likelyRegion
                )}
              </p>
            </div>
          </div>

          {/* Exposure Factors + Dot-Grid Cluster Graph */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
                  What a Stranger Can Learn
                </h2>
                <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300">
                  Sybil Status: {report.sybilAssessment.status}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {report.factors.map((factor) => (
                  <div
                    key={factor.id}
                    className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-4 transition-colors hover:border-zinc-300 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.12]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {factor.severity === "critical" || factor.severity === "high" ? (
                          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-500" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                        <span className="text-sm font-medium text-zinc-950 dark:text-white">
                          {factor.title}
                        </span>
                      </div>
                      <span className="rounded-full bg-zinc-200/70 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:bg-white/[0.06] dark:text-amber-300">
                        +{factor.points} pts
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {factor.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
              <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
                Linked Wallets Cluster Graph
              </h2>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Direct funding, gas sponsor, and exchange connections around this address.
              </p>

              <div className="mt-5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-[#08090A]">
                <svg
                  viewBox="0 0 420 230"
                  className="h-56 w-full"
                  role="img"
                  aria-label="Linked wallets graph"
                >
                  <defs>
                    <pattern
                      id="dotGrid"
                      width="18"
                      height="18"
                      patternUnits="userSpaceOnUse"
                    >
                      <circle
                        cx="2"
                        cy="2"
                        r="1"
                        className="fill-zinc-300/70 dark:fill-white/[0.08]"
                      />
                    </pattern>
                  </defs>
                  <rect width="420" height="230" fill="url(#dotGrid)" rx="8" />

                  {report.linkedWallets.length === 1 &&
                    report.dataMode === "live-rpc" &&
                    [
                      { x: 75, y: 55, label: "CEX Trail (Key Needed)" },
                      { x: 345, y: 55, label: "Funder (Key Needed)" },
                      { x: 75, y: 180, label: "Peers (Key Needed)" },
                    ].map((ghost) => (
                      <g key={ghost.label} opacity="0.45">
                        <line
                          x1={210}
                          y1={115}
                          x2={ghost.x}
                          y2={ghost.y}
                          stroke="#71717a"
                          strokeWidth="1.25"
                          strokeDasharray="3 4"
                        />
                        <circle
                          cx={ghost.x}
                          cy={ghost.y}
                          r={17}
                          className="fill-white dark:fill-[#111214]"
                          stroke="#71717a"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={ghost.x}
                          y={ghost.y + 30}
                          textAnchor="middle"
                          className="fill-zinc-500 dark:fill-zinc-400"
                          fontSize="9.5"
                          fontWeight="500"
                        >
                          {ghost.label}
                        </text>
                      </g>
                    ))}

                  {report.linkedWallets.slice(1).map((node, idx) => {
                    const positions = [
                      { x: 75, y: 55 },
                      { x: 345, y: 55 },
                      { x: 75, y: 180 },
                      { x: 345, y: 180 },
                      { x: 210, y: 30 },
                    ];
                    const pos = positions[idx % positions.length];
                    return (
                      <g key={node.id}>
                        <line
                          x1={210}
                          y1={115}
                          x2={pos.x}
                          y2={pos.y}
                          stroke={node.role === "cex" ? "#f43f5e" : "#f59e0b"}
                          strokeWidth="1.75"
                          strokeDasharray={node.role === "cex" ? "0" : "4 3"}
                          opacity="0.7"
                        />
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={19}
                          className="fill-white dark:fill-[#16181D]"
                          stroke={node.role === "cex" ? "#f43f5e" : "#0ea5e9"}
                          strokeWidth="2"
                        />
                        <text
                          x={pos.x}
                          y={pos.y + 32}
                          textAnchor="middle"
                          className="fill-zinc-700 dark:fill-zinc-300"
                          fontSize="10"
                          fontWeight="600"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}

                  <circle
                    cx={210}
                    cy={115}
                    r={34}
                    fill="#f59e0b"
                    fillOpacity="0.07"
                  />
                  <circle
                    cx={210}
                    cy={115}
                    r={25}
                    fill="#f59e0b"
                    fillOpacity="0.16"
                    stroke="#f59e0b"
                    strokeWidth="2.5"
                  />
                  <text
                    x={210}
                    y={119}
                    textAnchor="middle"
                    className="fill-amber-700 dark:fill-amber-200"
                    fontSize="11"
                    fontWeight="700"
                  >
                    Target
                  </text>
                </svg>

                <div className="mt-3 space-y-2 border-t border-zinc-200/80 pt-3 dark:border-white/[0.06]">
                  {report.linkedWallets.map((node) => (
                    <div
                      key={node.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-zinc-900 dark:text-zinc-200">
                        {node.label}
                      </span>
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {node.riskNote}
                      </span>
                    </div>
                  ))}
                  {report.linkedWallets.length === 1 &&
                    report.dataMode === "live-rpc" && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <span className="text-zinc-500 dark:text-zinc-400">
                          RPC alone only reads current state. Map historical counterparties:
                        </span>
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          className="font-semibold text-amber-600 underline hover:text-amber-500 dark:text-amber-400"
                        >
                          Add free BscScan key in Settings
                        </button>
                      </div>
                    )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {!report && !loading && (
        <section className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-8 text-center dark:border-white/[0.1] dark:bg-[#111214]/70">
          <p className="text-base font-semibold text-zinc-900 dark:text-white">
            New here? Try a 1-click audit in 3 seconds
          </p>
          <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Run a live BNB Chain RPC scan on the prefilled address, or load an offline scenario to see a full cluster graph immediately.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onScanAddress(inputAddress.trim())}
              className="flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.985] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Search className="h-3.5 w-3.5" />
              Run Live Scan Now
            </button>
            <button
              type="button"
              onClick={() => {
                setInputAddress("0x742d35Cc6634C0532925a3b844Bc454e4438f44e");
                onLoadDemo("whale");
              }}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-800 transition-all hover:bg-zinc-50 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
            >
              View Full Cluster Example (Scenario)
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
