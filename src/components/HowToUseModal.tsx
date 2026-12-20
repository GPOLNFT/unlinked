"use client";

import { X } from "lucide-react";

interface HowToUseModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowToUseModal({ open, onClose }: HowToUseModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to Use Unlinked"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md dark:bg-black/75"
    >
      <div className="animate-modal-in w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-7 shadow-2xl dark:border-white/[0.08] dark:bg-[#111214]">
        <div className="flex items-center justify-between border-b border-zinc-200/80 pb-4 dark:border-white/[0.07]">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
              How to Use Unlinked
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              4 simple steps to audit wallet exposure and move safely without leaving links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How to Use"
            className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.08]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Step 1: Exposure Scanner
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Paste any BSC address or load a 1-click sample wallet. Unlinked queries public BNB Chain RPCs to calculate your visible net worth, transaction trail, CEX links, and likely timezone.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Step 2: Clean &amp; Unlink
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Plan a migration to a fresh wallet. The Anti-Leak Guard actively blocks common mistakes like sending identical amounts, zero delay withdrawals, or funding gas from your old wallet.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Step 3: Nym Mixnet &amp; Routing Report
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Toggle Nym Mixnet ON so RPC calls do not leak your home IP alongside your wallet address. Run the Echo IP check and 3-flow latency benchmark, then export the Markdown/JSON Routing Report.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Step 4: Sybil Proof (Bonus)
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Moving to a fresh wallet makes you look like a bot to airdrops. Mint a single-use Semaphore ZK identity from your clean old wallet so your fresh wallet proves humanity once without revealing your old address.
            </p>
          </div>

          <div className="border-t border-zinc-200/80 pt-4 dark:border-white/[0.07]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Data Source Badges
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:text-emerald-300">
                Live BSC RPC: Real-time blockchain node query
              </span>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-sky-700 dark:text-sky-300">
                Demo Sample: Preloaded realistic scenario
              </span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-300">
                Nym Mixnet: Routed via Sphinx packets
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
