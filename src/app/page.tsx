"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { CleanWizard } from "@/components/CleanWizard";
import { ExposureScanner } from "@/components/ExposureScanner";
import { HowToUseModal } from "@/components/HowToUseModal";
import { Navbar, type ActiveTab } from "@/components/Navbar";
import { NymRoutingView } from "@/components/NymRoutingView";
import { SybilReputationView } from "@/components/SybilReputationView";
import { DEMO_WALLETS } from "@/lib/demo-wallets";
import {
  connectNymMixnet,
  disconnectNymMixnet,
  getMixnetConnectionStatus,
} from "@/lib/nym-router";
import { scanBscWallet } from "@/lib/scanner";
import { connectInjectedWallet } from "@/lib/wallet";
import type { ExposureReport, NetworkId, RoutingFlowEntry } from "@/lib/types";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("scanner");
  const [network, setNetwork] = useState<NetworkId>("bsc-mainnet");
  const [report, setReport] = useState<ExposureReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanProgress, setScanProgress] = useState<{
    label: string;
    percent: number;
  } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [connectedAddress, setConnectedAddress] = useState<string | null>(null);

  const [mixnetEnabled, setMixnetEnabled] = useState(true);
  const [mixnetStatus, setMixnetStatus] = useState<
    "disconnected" | "connecting" | "connected" | "error"
  >("connecting");
  const [mixnetError, setMixnetError] = useState<string | null>(null);
  const [strictBypassGuard, setStrictBypassGuard] = useState(false);

  const [routingEntries, setRoutingEntries] = useState<RoutingFlowEntry[]>([]);
  const [howToUseOpen, setHowToUseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bscscanApiKey, setBscscanApiKey] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem("unlinked-theme");
    const initial = saved === "light" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", initial === "dark");
    if (initial !== "dark") {
      queueMicrotask(() => setTheme(initial));
    }

    // Auto-connect Nym Mixnet on startup so outbound RPC queries are protected by default
    let cancelled = false;
    (async () => {
      const res = await connectNymMixnet();
      if (cancelled) return;
      if (res.ok) {
        setMixnetStatus("connected");
      } else {
        setMixnetStatus("error");
        setMixnetError(res.error ?? "Failed to connect to Nym mixnet gateway");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem("unlinked-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const addLog = (entry: RoutingFlowEntry) => {
    setRoutingEntries((prev) => [entry, ...prev].slice(0, 100));
  };

  const handleToggleMixnet = async () => {
    if (mixnetEnabled) {
      await disconnectNymMixnet();
      setMixnetEnabled(false);
      setMixnetStatus("disconnected");
      setMixnetError(null);
      return;
    }

    setMixnetEnabled(true);
    setMixnetStatus("connecting");
    setMixnetError(null);
    const res = await connectNymMixnet();
    if (res.ok) {
      setMixnetStatus("connected");
    } else {
      setMixnetStatus("error");
      setMixnetError(res.error ?? "Failed to connect to Nym mixnet gateway");
    }
  };

  const handleConnectWallet = async (): Promise<string | null> => {
    setScanError(null);
    try {
      const addr = await connectInjectedWallet();
      setConnectedAddress(addr);
      return addr;
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : "Could not connect browser wallet."
      );
      return null;
    }
  };

  const syncMixnetState = () => {
    const current = getMixnetConnectionStatus();
    setMixnetStatus(current.status);
    setMixnetError(current.error);
  };

  const handleScanAddress = async (address: string) => {
    setLoading(true);
    setScanProgress({ label: "Starting scan...", percent: 10 });
    setScanError(null);
    try {
      const result = await scanBscWallet({
        address,
        network,
        preferMixnet: mixnetEnabled,
        strictBypassGuard: mixnetEnabled ? strictBypassGuard : false,
        bscscanApiKey,
        onLog: addLog,
        onProgress: (label, percent) => setScanProgress({ label, percent }),
      });
      setReport(result);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : "Failed to scan address on BNB Chain."
      );
    } finally {
      syncMixnetState();
      setScanProgress(null);
      setLoading(false);
    }
  };

  const handleLoadDemo = (key: "whale" | "farmer" | "fresh") => {
    setScanError(null);
    setReport({
      ...DEMO_WALLETS[key],
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-[#FBFBFC] text-zinc-950 transition-colors duration-300 dark:bg-[#08090A] dark:text-zinc-100">
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        network={network}
        onNetworkChange={setNetwork}
        mixnetEnabled={mixnetEnabled}
        mixnetStatus={mixnetStatus}
        onToggleMixnet={handleToggleMixnet}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenHowToUse={() => setHowToUseOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Guided Next-Step Bar for First-Time Users & Judges */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/[0.08] via-white to-emerald-500/[0.06] px-5 py-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-amber-400/20 dark:from-amber-500/[0.08] dark:via-[#111214] dark:to-emerald-500/[0.06]">
          <div className="flex items-center gap-3 text-xs">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-[11px] font-bold text-zinc-950">
              {activeTab === "scanner"
                ? report
                  ? "✓"
                  : "1"
                : activeTab === "nym"
                  ? "2"
                  : activeTab === "clean"
                    ? "3"
                    : "Lab"}
            </span>
            <p className="font-medium text-zinc-800 dark:text-zinc-200">
              {activeTab === "scanner" && !report && (
                <>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    Start here:
                  </span>{" "}
                  Paste any BNB Chain address and click <strong>Scan My Wallet</strong> (no wallet connection required), or click a <strong>Scenario Preview</strong> preset.
                </>
              )}
              {activeTab === "scanner" && report && (
                <>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    Audit complete:
                  </span>{" "}
                  Next, verify your network protection in <strong>Connection Privacy</strong> or plan a move in <strong>Migration Planner</strong>.
                </>
              )}
              {activeTab === "clean" && (
                <>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    Planning Tool Only:
                  </span>{" "}
                  Review direct-link risks with the Anti-Leak Guard, then verify your network in <strong>Connection Privacy</strong>.
                </>
              )}
              {activeTab === "nym" && (
                <>
                  <span className="font-semibold text-sky-700 dark:text-sky-300">
                    Connection Privacy:
                  </span>{" "}
                  Click <strong>Verify My Connection</strong> to test Echo IP, 3-Flow RPC latency, and Bypass Guard, then export your <strong>Audit Certificate</strong>.
                </>
              )}
              {activeTab === "reputation" && (
                <>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    Experimental Lab:
                  </span>{" "}
                  Local Semaphore v4 prototype exploring single-use activity credentials (no on-chain verifier deployed).
                </>
              )}
            </p>
          </div>

          {activeTab === "scanner" && report && (
            <button
              type="button"
              onClick={() => setActiveTab("nym")}
              className="shrink-0 whitespace-nowrap rounded-xl bg-zinc-950 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Go to Connection Privacy →
            </button>
          )}
          {activeTab === "clean" && (
            <button
              type="button"
              onClick={() => setActiveTab("nym")}
              className="shrink-0 whitespace-nowrap rounded-xl bg-zinc-950 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Next: Connection Privacy →
            </button>
          )}
        </div>
        {activeTab === "scanner" && (
          <ExposureScanner
            report={report}
            loading={loading}
            scanProgress={scanProgress}
            error={scanError}
            connectedAddress={connectedAddress}
            mixnetEnabled={mixnetEnabled}
            mixnetStatus={mixnetStatus}
            strictBypassGuard={strictBypassGuard}
            onRetryMixnet={async () => {
              setMixnetEnabled(true);
              setMixnetStatus("connecting");
              setMixnetError(null);
              setScanError(null);
              const res = await connectNymMixnet();
              if (res.ok) {
                setMixnetStatus("connected");
              } else {
                setMixnetStatus("error");
                setMixnetError(res.error ?? "Failed to connect to Nym mixnet gateway");
              }
            }}
            onSwitchToClearnet={async (addressToScan) => {
              await disconnectNymMixnet();
              setMixnetEnabled(false);
              setMixnetStatus("disconnected");
              setMixnetError(null);
              setScanError(null);
              if (addressToScan) {
                setLoading(true);
                setScanProgress({ label: "Scanning via Clearnet RPC...", percent: 25 });
                try {
                  const result = await scanBscWallet({
                    address: addressToScan,
                    network,
                    preferMixnet: false,
                    strictBypassGuard: false,
                    bscscanApiKey,
                    onLog: addLog,
                    onProgress: (label, percent) => setScanProgress({ label, percent }),
                  });
                  setReport(result);
                } catch (err) {
                  setScanError(
                    err instanceof Error ? err.message : "Failed to scan address."
                  );
                } finally {
                  setScanProgress(null);
                  setLoading(false);
                }
              }
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onConnectWallet={handleConnectWallet}
            onScanAddress={handleScanAddress}
            onLoadDemo={handleLoadDemo}
            onProceedToClean={() => setActiveTab("clean")}
          />
        )}

        {activeTab === "clean" && (
          <CleanWizard
            report={report}
            mixnetEnabled={mixnetEnabled}
            connectedAddress={connectedAddress}
            onConnectWallet={handleConnectWallet}
            onEnableMixnet={async () => {
              if (!mixnetEnabled) {
                await handleToggleMixnet();
              }
            }}
            onScanFreshAddress={async (addr) => {
              setActiveTab("scanner");
              await handleScanAddress(addr);
            }}
            onProceedToSybilProof={() => setActiveTab("reputation")}
          />
        )}

        {activeTab === "nym" && (
          <NymRoutingView
            mixnetEnabled={mixnetEnabled}
            mixnetStatus={mixnetStatus}
            mixnetError={mixnetError}
            strictBypassGuard={strictBypassGuard}
            onToggleMixnet={handleToggleMixnet}
            onToggleStrictGuard={() => setStrictBypassGuard((v) => !v)}
            onSyncMixnetStatus={syncMixnetState}
            entries={routingEntries}
            onAddLog={addLog}
          />
        )}

        {activeTab === "reputation" && <SybilReputationView report={report} />}
      </main>

      <footer className="border-t border-zinc-200/70 py-6 text-center text-xs text-zinc-600 dark:border-white/[0.06] dark:text-zinc-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 sm:flex-row sm:px-8">
          <span>Unlinked - BNB Chain Privacy &amp; Exposure Audit</span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] dark:border-white/[0.08]">
              Nym Mixnet
            </span>
            <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] dark:border-white/[0.08]">
              AnomaPay
            </span>
            <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] dark:border-white/[0.08]">
              Semaphore v4 ZK
            </span>
          </div>
        </div>
      </footer>

      <HowToUseModal
        open={howToUseOpen}
        onClose={() => setHowToUseOpen(false)}
      />

      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scanner Settings"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md dark:bg-black/75"
        >
          <div className="animate-modal-in w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-7 shadow-2xl dark:border-white/[0.08] dark:bg-[#111214]">
            <div className="flex items-center justify-between border-b border-zinc-200/80 pb-3.5 dark:border-white/[0.07]">
              <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
                Scanner Settings
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close Settings"
                className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Optional History Key (Free BscScan / Etherscan v2 API Key)
                </label>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  What does this do? Standard BNB Chain RPC nodes only show your current balance. Adding a free API key from bscscan.com/apis lets Unlinked read past transfers to detect exchange hot-wallet links, neighbor wallets, and probabilistic active hours. Completely optional.
                </p>
                <input
                  type="password"
                  value={bscscanApiKey}
                  onChange={(e) => setBscscanApiKey(e.target.value)}
                  placeholder="Optional free API key..."
                  className="mt-2.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-white/25"
                />
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="w-full rounded-xl bg-zinc-950 py-2.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.985] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                Save &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
