"use client";

import { useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { evaluateMigrationPlan } from "@/lib/anti-leak";
import {
  createAnomaShieldedBundle,
  type AnomaShieldedBundle,
} from "@/lib/anomapay";
import { sendBscTestnetTx } from "@/lib/wallet";
import type { ExposureReport } from "@/lib/types";

interface CleanWizardProps {
  report: ExposureReport | null;
  mixnetEnabled: boolean;
  connectedAddress: string | null;
  onConnectWallet: () => Promise<string | null>;
  onEnableMixnet: () => Promise<void>;
  onScanFreshAddress: (address: string) => Promise<void>;
  onProceedToSybilProof: () => void;
}

export function CleanWizard({
  report,
  mixnetEnabled,
  connectedAddress,
  onConnectWallet,
  onEnableMixnet,
  onScanFreshAddress,
  onProceedToSybilProof,
}: CleanWizardProps) {
  const isOwnerConnected = Boolean(
    connectedAddress &&
      (!report ||
        connectedAddress.toLowerCase() === report.address.toLowerCase())
  );
  const sourceAddress =
    connectedAddress ?? report?.address ?? "No source wallet selected yet";
  const [freshAddress, setFreshAddress] = useState(
    "0x9f0271B44a90E112c38d8a1044e20911f8843C11"
  );
  const [generatedPrivateKey, setGeneratedPrivateKey] = useState<string | null>(
    null
  );
  const [txConsentConfirmed, setTxConsentConfirmed] = useState(false);
  const [amountBnb, setAmountBnb] = useState("0.01");
  const [splitCount, setSplitCount] = useState(3);
  const [minDelayMinutes, setMinDelayMinutes] = useState(30);
  const [fundGasFromOldWallet, setFundGasFromOldWallet] = useState(false);
  const [anomaBundle, setAnomaBundle] = useState<AnomaShieldedBundle | null>(null);
  const [anomaLoading, setAnomaLoading] = useState(false);
  const [anomaError, setAnomaError] = useState<string | null>(null);
  const [txSending, setTxSending] = useState(false);
  const [liveTx, setLiveTx] = useState<{
    txHash: string;
    explorerUrl: string;
    chunkAmount: string;
  } | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  const evaluation = useMemo(
    () =>
      evaluateMigrationPlan({
        totalAmountBnb: Number.parseFloat(amountBnb) || 0,
        splitCount,
        minDelayMinutes,
        fundGasFromOldWallet,
        useMixnetForBroadcast: mixnetEnabled,
      }),
    [amountBnb, splitCount, minDelayMinutes, fundGasFromOldWallet, mixnetEnabled]
  );

  const beforeScore = report ? report.exposureScore : null;

  return (
    <div className="animate-fade-up space-y-8">
      <section className="rounded-3xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-white/[0.08] dark:bg-[#111214] sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
          Wallet Migration Planner (Planning Tool Only)
        </p>
        <h1 className="mt-2.5 text-2xl font-semibold tracking-[-0.03em] text-zinc-950 dark:text-white sm:text-3xl">
          Plan a wallet migration and review direct-link risks before moving funds.
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
          Planning tool only. This module checks common correlation risks (amount, timing, and direct gas funding) and previews an AnomaPay PayAddress. It does not execute automated mainnet shielded transfers.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214] lg:col-span-2">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
            Step 1: Source &amp; Fresh Destination Wallet
          </h2>

          <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 text-xs dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div>
              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Source Wallet (From):{" "}
              </span>
              <span className="font-mono font-semibold text-zinc-950 dark:text-white break-all">
                {sourceAddress}
              </span>
            </div>
            {!isOwnerConnected && (
              <p className="text-amber-700 dark:text-amber-300">
                Read-Only Planning Mode: You are viewing a third-party or demo address. You can plan splits and preview an AnomaPay PayAddress, but live on-chain transfers are locked until you connect the owner wallet.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Fresh Destination Wallet (To)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const pk = generatePrivateKey();
                    const account = privateKeyToAccount(pk);
                    setFreshAddress(account.address);
                    setGeneratedPrivateKey(pk);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 hover:text-amber-500 dark:text-amber-400"
                >
                  <KeyRound className="h-3 w-3" />
                  Generate Fresh Wallet
                </button>
              </div>
              <input
                type="text"
                value={freshAddress}
                onChange={(e) => {
                  setFreshAddress(e.target.value);
                  setGeneratedPrivateKey(null);
                }}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 font-mono text-xs text-zinc-950 transition-colors focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-white dark:focus:border-white/25 dark:focus:bg-[#08090A]"
              />
              {generatedPrivateKey && (
                <p className="mt-1.5 break-all rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 font-mono text-[10px] text-amber-800 dark:text-amber-200">
                  Generated locally. Save this private key before sending real funds: {generatedPrivateKey}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Amount to Shield &amp; Move (BNB)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={amountBnb}
                onChange={(e) => setAmountBnb(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 font-mono text-xs text-zinc-950 transition-colors focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-white dark:focus:border-white/25 dark:focus:bg-[#08090A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Exit Split Chunks (Breaks 1:1 Amount Match)
              </label>
              <select
                value={splitCount}
                onChange={(e) => setSplitCount(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs font-medium text-zinc-900 transition-colors focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-white dark:focus:border-white/25 dark:focus:bg-[#08090A]"
              >
                <option value={1}>1 Chunk (Unsafe: Exact Match)</option>
                <option value={2}>2 Uneven Chunks</option>
                <option value={3}>3 Uneven Chunks (Recommended)</option>
                <option value={4}>4 Uneven Chunks</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Minimum Withdrawal Delay (Minutes)
              </label>
              <select
                value={minDelayMinutes}
                onChange={(e) => setMinDelayMinutes(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs font-medium text-zinc-900 transition-colors focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-white dark:focus:border-white/25 dark:focus:bg-[#08090A]"
              >
                <option value={5}>5 min (Unsafe: Timing Leak)</option>
                <option value={15}>15 min</option>
                <option value={30}>30 min (Recommended)</option>
                <option value={60}>60 min</option>
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 transition-colors hover:border-zinc-300 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.12]">
            <input
              type="checkbox"
              checked={fundGasFromOldWallet}
              onChange={(e) => setFundGasFromOldWallet(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-amber-500 focus:ring-amber-500 dark:border-zinc-600 dark:bg-zinc-900"
            />
            <div>
              <span className="text-xs font-semibold text-zinc-950 dark:text-white">
                Send 0.01 BNB gas directly from old wallet to fresh wallet
              </span>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Toggle this ON to test how the Anti-Leak Guard catches direct gas-sponsoring mistakes.
              </p>
            </div>
          </label>

          {evaluation.warnings.length > 0 ? (
            <div className="space-y-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
                <AlertOctagon className="h-4 w-4" />
                Anti-Leak Guard Blocked Unsafe Plan ({evaluation.warnings.length} Risk{evaluation.warnings.length === 1 ? "" : "s"})
              </div>
              <ul className="space-y-1.5 text-xs text-rose-700 dark:text-rose-200">
                {evaluation.warnings.map((w) => (
                  <li key={w}>- {w}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={async () => {
                  setSplitCount(3);
                  setMinDelayMinutes(30);
                  setFundGasFromOldWallet(false);
                  if (!mixnetEnabled) {
                    await onEnableMixnet();
                  }
                }}
                className="mt-2 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-rose-500 active:scale-[0.98] dark:bg-rose-500 dark:text-zinc-950 dark:hover:bg-rose-400"
              >
                Auto-Fix All Leaks
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Migration Plan Checks Passed: No Configured Direct-Link Risks Detected
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {evaluation.suggestedChunks.map((chunk, idx) => (
                  <div
                    key={`${chunk}-${idx}`}
                    className="rounded-xl border border-emerald-500/25 bg-white p-3 text-xs dark:bg-[#08090A]"
                  >
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Exit #{idx + 1}
                    </p>
                    <p className="mt-1 font-mono text-sm font-semibold text-zinc-950 dark:text-white">
                      {chunk} BNB
                    </p>
                    <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                      Delay: +{evaluation.suggestedDelaysMinutes[idx]} min
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <label
            className={`flex items-start gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02] ${
              isOwnerConnected ? "cursor-pointer" : "cursor-not-allowed opacity-60"
            }`}
          >
            <input
              type="checkbox"
              disabled={!isOwnerConnected}
              checked={txConsentConfirmed}
              onChange={(e) => setTxConsentConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-emerald-500 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-900"
            />
            <span className="text-xs text-zinc-600 dark:text-zinc-300">
              {isOwnerConnected
                ? "I confirm broadcasting Exit #1 from my connected wallet on BSC Testnet (Chain ID 97) to the destination address above (optional for live on-chain proof)."
                : "Connect the owner wallet (via Connect Wallet) to enable live BSC Testnet broadcasting."}
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={!evaluation.safe || anomaLoading}
              onClick={async () => {
                setAnomaError(null);
                setAnomaLoading(true);
                try {
                  const bundle = await createAnomaShieldedBundle({
                    destinationAddress: freshAddress,
                    chunks: evaluation.suggestedChunks,
                    delaysMinutes: evaluation.suggestedDelaysMinutes,
                  });
                  setAnomaBundle(bundle);
                } catch (err) {
                  setAnomaError(
                    err instanceof Error
                      ? err.message
                      : "Failed to initialize AnomaPay SDK keyring."
                  );
                } finally {
                  setAnomaLoading(false);
                }
              }}
              className="flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {anomaLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              Generate AnomaPay Shielded Exit
            </button>

            <button
              type="button"
              disabled={!isOwnerConnected || !evaluation.safe || !txConsentConfirmed || txSending}
              onClick={async () => {
                setTxError(null);
                setLiveTx(null);
                setTxSending(true);
                try {
                  const from = connectedAddress ?? (await onConnectWallet());
                  if (!from) {
                    throw new Error(
                      "No browser wallet detected. Install MetaMask or Rabby to broadcast a live BSC Testnet transaction."
                    );
                  }
                  const firstChunk = evaluation.suggestedChunks[0] ?? "0.004";
                  const res = await sendBscTestnetTx({
                    from,
                    to: freshAddress,
                    amountBnb: firstChunk,
                  });
                  setLiveTx({
                    ...res,
                    chunkAmount: firstChunk,
                  });
                } catch (err) {
                  setTxError(
                    err instanceof Error
                      ? err.message
                      : "Failed to broadcast BSC Testnet transaction."
                  );
                } finally {
                  setTxSending(false);
                }
              }}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.985] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 dark:disabled:bg-white/[0.08] dark:disabled:text-zinc-400"
            >
              {txSending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Send Live BSC Testnet Tx (Exit #1)
            </button>

            <button
              type="button"
              onClick={() => onScanFreshAddress(freshAddress)}
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-800 transition-all hover:bg-zinc-50 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
            >
              Re-Scan Fresh Wallet (Live RPC)
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {evaluation.recommendations.length > 0 && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3.5 text-xs text-amber-800 dark:text-amber-200">
              {evaluation.recommendations.map((rec) => (
                <p key={rec}>- {rec}</p>
              ))}
            </div>
          )}

          {txError && (
            <div className="animate-fade-up rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
              <p className="font-semibold">Live Testnet Broadcast Notice</p>
              <p className="mt-1">{txError}</p>
            </div>
          )}

          {liveTx && (
            <div className="animate-fade-up rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-900 dark:text-emerald-100">
              <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Live BSC Testnet Transaction Broadcasted ({liveTx.chunkAmount} tBNB)
              </div>
              <p className="mt-1 font-mono text-[11px] break-all text-zinc-700 dark:text-zinc-300">
                Tx Hash: {liveTx.txHash}
              </p>
              <a
                href={liveTx.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-emerald-700 underline dark:text-emerald-300"
              >
                Verify on BscScan Testnet
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          {anomaError && (
            <div className="animate-fade-up rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
              <p className="font-semibold">AnomaPay SDK Notice</p>
              <p className="mt-1">{anomaError}</p>
            </div>
          )}

          {anomaBundle && (
            <div className="animate-fade-up rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-sky-900 dark:text-sky-100">
              <div className="flex items-center gap-2 font-semibold text-sky-700 dark:text-sky-300">
                <CheckCircle2 className="h-4 w-4" />
                AnomaPay Shielded Keyring &amp; PayAddress Preview (@anomaorg/anoma-app-sdk)
              </div>
              <div className="mt-2.5 space-y-1.5 rounded-lg border border-sky-500/20 bg-white/70 p-3 font-mono text-[11px] dark:bg-[#08090A]/80">
                <div className="break-all">
                  <span className="text-zinc-500">Shielded PayAddress: </span>
                  <span className="text-zinc-950 dark:text-white">
                    {anomaBundle.payAddress}
                  </span>
                </div>
                <div className="break-all">
                  <span className="text-zinc-500">Encryption PubKey: </span>
                  <span className="text-sky-700 dark:text-sky-300">
                    {anomaBundle.encryptionPublicKey}
                  </span>
                </div>
                <div className="break-all">
                  <span className="text-zinc-500">Nullifier Commitment: </span>
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {anomaBundle.nullifierCommitment}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-start gap-5 rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
              Before vs. After Exposure
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Projected privacy gain once funds move through the guided plan.
            </p>

            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.07] p-4">
                <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  Old Wallet Exposure
                </p>
                <p className="mt-1 font-mono text-3xl font-semibold text-zinc-950 tabular-nums dark:text-white">
                  {beforeScore !== null ? `${beforeScore} / 100` : "Not scanned"}
                </p>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  {beforeScore !== null
                    ? "Measured from current scan report."
                    : "Scan a wallet in Tab 01 first to measure its exposure."}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-4">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  After Migration Status
                </p>
                <p className="mt-1 font-mono text-lg font-semibold text-zinc-950 dark:text-white">
                  Not yet measured
                </p>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  {evaluation.safe
                    ? "Plan rules passed. Re-scan your fresh wallet after moving funds to measure its live score."
                    : `Plan has ${evaluation.warnings.length} configured leak warning(s). Fix them before migrating.`}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Sparkles className="h-4 w-4" />
              Experimental Activity Credential
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              Explore a local Semaphore identity prototype. This does not verify human identity, unique personhood, or provide an on-chain credential.
            </p>
            <button
              type="button"
              onClick={onProceedToSybilProof}
              className="mt-3 w-full rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 transition-all hover:bg-amber-400 active:scale-[0.98]"
            >
              Explore Sybil Lab
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
