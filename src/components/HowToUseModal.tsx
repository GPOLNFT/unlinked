"use client";

import { useState } from "react";
import { BookOpen, HelpCircle, Rocket, X } from "lucide-react";

interface HowToUseModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalSection = "guide" | "methodology" | "faq";

export function HowToUseModal({ open, onClose }: HowToUseModalProps) {
  const [section, setSection] = useState<ModalSection>("guide");

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to Use Unlinked & Methodology"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md dark:bg-black/75"
    >
      <div className="animate-modal-in flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#111214]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-6 py-4 dark:border-white/[0.07]">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
              Guide, Methodology &amp; Roadmap
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Everything Unlinked does, explained in plain English.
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

        {/* Sub-navigation */}
        <div className="border-b border-zinc-200/80 px-6 py-2.5 dark:border-white/[0.07]">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-zinc-100 p-1 dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => setSection("guide")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                section === "guide"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-white/[0.1] dark:text-white"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              How to Use
            </button>
            <button
              type="button"
              onClick={() => setSection("methodology")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                section === "methodology"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-white/[0.1] dark:text-white"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              How It Works
            </button>
            <button
              type="button"
              onClick={() => setSection("faq")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                section === "faq"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-white/[0.1] dark:text-white"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <Rocket className="h-3.5 w-3.5" />
              FAQ &amp; What&apos;s Next
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-6 py-5 text-sm text-zinc-600 dark:text-zinc-300">
          {section === "guide" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Step 1: Exposure Scanner
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Paste any BNB Chain address or click Connect Wallet (read-only). Click Scan Exposure to see your visible balance, outbound transaction count, and exposure score.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Step 2: Clean &amp; Unlink
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Plan a safer move to a fresh wallet. The Anti-Leak Guard warns you before you make common mistakes like sending identical amounts or funding gas directly from your old wallet, and lets you generate an AnomaPay shielded PayAddress.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Step 3: Nym Routing &amp; Audit Certificate
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Click Run All Verification Checks to compare your clearnet IP vs. Nym Mixnet exit IP, benchmark 3 live BNB Chain RPC calls, test the fail-closed Bypass Guard, and export a tamper-evident Privacy Audit Certificate.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Step 4: Sybil Proof (Bonus)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Fresh private wallets often look like bots to airdrops. Test how a single-use Semaphore identity commitment prevents duplicate claims without linking back to your old address.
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
                    Simulated Scenario: Offline illustrative preset
                  </span>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-300">
                    Nym Mixnet: Routed via Sphinx packets
                  </span>
                </div>
              </div>
            </div>
          )}

          {section === "methodology" && (
            <div className="space-y-3.5 text-xs leading-relaxed">
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  1. Why Network Privacy Matters (Nym Mixnet)
                </p>
                <p className="mt-1">
                  Every time a normal wallet checks your balance, it sends a direct request from your home IP to an RPC server. That server can log your IP alongside your wallet address. Unlinked routes your RPC requests through the Nym Mixnet (encrypted multi-hop Sphinx packets) so the RPC node sees a Nym exit IP instead of yours.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  2. Strict Bypass Guard vs. Smart Fallback
                </p>
                <p className="mt-1">
                  By default, if a Nym gateway is unreachable on your network, Unlinked falls back smoothly so your scan never breaks. When you turn Strict Bypass Guard ON in Nym Routing, Unlinked fails closed and blocks clearnet requests rather than leaking your IP.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  3. Privacy Audit Certificate (Canonical SHA-256)
                </p>
                <p className="mt-1">
                  Instead of asking you to trust a promise, Unlinked records every outbound request in a live ledger, bundles your Echo IP comparison and 3-flow RPC latencies into a canonical JSON document, and hashes it with SHA-256. Anyone can re-upload the JSON file to verify nothing was altered.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  4. Anti-Leak Guard &amp; AnomaPay Keyring
                </p>
                <p className="mt-1">
                  Moving funds to a fresh wallet is easy to get wrong: sending the exact same amount, withdrawing minutes later, or sending gas from your old wallet permanently links both addresses. Anti-Leak Guard catches those patterns and prepares randomized uneven splits alongside a real AnomaPay shielded PayAddress.
                </p>
              </div>
            </div>
          )}

          {section === "faq" && (
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Frequently Asked Questions
                </p>
                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <p className="font-semibold text-zinc-950 dark:text-white">
                    Can someone clean or move funds from another person&apos;s wallet?
                  </p>
                  <p className="mt-1">
                    No. Only the wallet owner holding the private key in MetaMask or Rabby can sign transactions. Scanning any third-party address automatically switches Clean &amp; Unlink into Read-Only Planning Mode.
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <p className="font-semibold text-zinc-950 dark:text-white">
                    What is the optional History Key in Settings?
                  </p>
                  <p className="mt-1">
                    Standard BNB Chain RPC nodes only show your current balance and outbound nonce. Adding a free BscScan API key lets Unlinked read past transfers to map neighbor wallets, exchange trails, and probabilistic active hours.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-zinc-200/80 pt-4 dark:border-white/[0.07]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  What&apos;s Next (Roadmap)
                </p>
                <ul className="space-y-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-4">
                  <li>
                    <strong>Full AnomaPay Shielded Relayer Settlement:</strong> Connect the generated AnomaPay PayAddress directly to live Anoma relayer settlement for end-to-end shielded withdrawals.
                  </li>
                  <li>
                    <strong>Multichain Wallet Hygiene:</strong> Expand from BNB Chain to Ethereum, Arbitrum, Base, and Optimism, combining token approval revokes with exposure audits.
                  </li>
                  <li>
                    <strong>On-Chain Semaphore ZK Verifier:</strong> Deploy the Semaphore v4 verifier contract on BNB Chain so fresh wallets can prove unique human reputation directly on-chain.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
