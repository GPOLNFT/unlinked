"use client";

import { useState } from "react";
import { BookOpen, Compass, HelpCircle, Rocket, X } from "lucide-react";

interface HowToUseModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalSection = "guide" | "toolmap" | "methodology" | "faq";

export function HowToUseModal({ open, onClose }: HowToUseModalProps) {
  const [section, setSection] = useState<ModalSection>("guide");

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unlinked User Guide, Tool Map & Methodology"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md dark:bg-black/75"
    >
      <div className="animate-modal-in flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#111214]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-6 py-4 dark:border-white/[0.07]">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
              User Guide &amp; Tool Map
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Plain-English walkthrough of every tab, button, and badge in Unlinked.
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
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1 sm:grid-cols-4 dark:bg-white/[0.04]">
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
              Quick Start
            </button>
            <button
              type="button"
              onClick={() => setSection("toolmap")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                section === "toolmap"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-white/[0.1] dark:text-white"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              Tool Map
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
              FAQ &amp; Next
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-6 py-5 text-sm text-zinc-600 dark:text-zinc-300">
          {section === "guide" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
                <strong>Safe &amp; Read-Only:</strong> Unlinked is not a wallet and never asks for your seed phrase or private key. Pasting a public address is safe, and Connect Wallet only reads your address. Only the optional BSC Testnet demo button in Tab 02 asks for a test-token signature.
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Step 1: Wallet Audit (Tab 01)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Paste any BNB Chain address or click Connect Wallet, then click Scan My Wallet. If Nym Mixnet is slow on your network (~15s), Smart Fallback finishes the scan over clearnet, or you can click Scan on Clearnet Now. Review your Privacy Exposure Level (visibility, not a security flaw), Public Balance Visibility, and What a Stranger Can Learn.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Step 2: Connection Privacy &amp; Audit Certificate (Tab 02)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Click Verify My Connection to run Echo IP, 3-Flow RPC latency, and the 3-Step Bypass Suite. Export your SHA-256 Privacy Audit Certificate (.md or .json) and optionally anchor its hash on BSC Testnet (AuditRegistry.sol).
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Step 3: Migration Planner (Tab 03)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Plan a safer move to a fresh wallet (planning tool only). Configure uneven split chunks (3+ recommended), delays (15+ minutes), and keep old-wallet gas funding unchecked until Migration Plan Checks Passed turns green. You can also preview an AnomaPay shielded PayAddress or test a single BSC Testnet exit.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Advanced Lab: Sybil Lab (Beta)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Experimental local Semaphore v4 prototype exploring single-use nullifiers without linking back to an old address (does not verify human identity or unique personhood on-chain).
                </p>
              </div>

              <div className="border-t border-zinc-200/80 pt-4 dark:border-white/[0.07]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Data Source &amp; Route Badges
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:text-emerald-300">
                    Live BSC RPC: Real-time node query
                  </span>
                  <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-sky-700 dark:text-sky-300">
                    Simulated Scenario: Offline preset
                  </span>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-300">
                    Nym Mixnet: Sphinx tunnel routing
                  </span>
                </div>
              </div>
            </div>
          )}

          {section === "toolmap" && (
            <div className="space-y-3 text-xs leading-relaxed">
              {/* Visual UI Layout Map */}
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/90 p-3.5 dark:border-white/[0.08] dark:bg-[#08090A]">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Visual Screen &amp; Navigation Map
                </p>

                {/* Miniature Top Bar */}
                <div className="rounded-lg border border-zinc-200 bg-white p-2 dark:border-white/[0.08] dark:bg-[#111214]">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                      Unlinked Logo (Home)
                    </span>
                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                        BSC Mainnet / Testnet
                      </span>
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                        Nym: ON / Offline
                      </span>
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                        Theme
                      </span>
                      <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-sky-700 dark:text-sky-300">
                        How to Use
                      </span>
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                        Gear (BscScan Key)
                      </span>
                    </div>
                  </div>

                  {/* Miniature 4-Tab Bar */}
                  <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-1.5 text-center">
                      <p className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        01
                      </p>
                      <p className="text-[10px] font-semibold text-zinc-900 dark:text-white">
                        Exposure Scanner
                      </p>
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-400">
                        Scan + 4 Cards + Graph
                      </p>
                    </div>
                    <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-center">
                      <p className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        02
                      </p>
                      <p className="text-[10px] font-semibold text-zinc-900 dark:text-white">
                        Clean &amp; Unlink
                      </p>
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-400">
                        Anti-Leak + AnomaPay
                      </p>
                    </div>
                    <div className="rounded-md border border-sky-500/30 bg-sky-500/10 p-1.5 text-center">
                      <p className="font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        03
                      </p>
                      <p className="text-[10px] font-semibold text-zinc-900 dark:text-white">
                        Nym Routing
                      </p>
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-400">
                        Echo + 3-Flow + Cert
                      </p>
                    </div>
                    <div className="rounded-md border border-purple-500/30 bg-purple-500/10 p-1.5 text-center">
                      <p className="font-mono text-[10px] font-bold text-purple-700 dark:text-purple-300">
                        04
                      </p>
                      <p className="text-[10px] font-semibold text-zinc-900 dark:text-white">
                        Sybil Proof
                      </p>
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-400">
                        Semaphore Prototype
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  Top Bar Controls
                </p>
                <ul className="mt-1.5 space-y-1">
                  <li><strong>Unlinked Logo:</strong> Returns to Tab 01 from anywhere.</li>
                  <li><strong>Network Selector:</strong> Switch between BSC Mainnet (56) and BSC Testnet (97).</li>
                  <li><strong>Nym Mixnet Badge:</strong> Toggles Mixnet routing (10-25s handshake; falls back to Offline if blocked by your ISP).</li>
                  <li><strong>Gear Icon (Settings):</strong> Add an optional free BscScan API key to unlock exchange links, cluster graph, and activity window.</li>
                </ul>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  Tab 01: Exposure Scanner Cards
                </p>
                <ul className="mt-1.5 space-y-1">
                  <li><strong>Exposure Score (0-100):</strong> How visible your public trail is (0-24 Low, 25-49 Moderate, 50-74 High, 75+ Critical).</li>
                  <li><strong>Visible Net Worth:</strong> Native BNB plus USDT, USDC, and FDUSD balances. Shows Unavailable if price feed is unreachable.</li>
                  <li><strong>Exchange (KYC) Links &amp; Activity Window:</strong> Require an optional BscScan key; otherwise show Optional History Trace.</li>
                  <li><strong>Scenario Buttons:</strong> Offline sample presets for quick exploration, never your live wallet.</li>
                </ul>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  Tab 02: Clean &amp; Unlink Controls
                </p>
                <ul className="mt-1.5 space-y-1">
                  <li><strong>Generate Fresh Wallet:</strong> Creates a new keypair locally in your browser (save the key once shown).</li>
                  <li><strong>Auto-Fix All Leaks:</strong> Sets 3+ uneven chunks, 30m+ delays, and disables old-wallet gas funding.</li>
                  <li><strong>AnomaPay Shielded Exit:</strong> Local PayAddress derivation preview (no live relayer settlement yet).</li>
                  <li><strong>Send Live BSC Testnet Tx:</strong> Test-only tBNB transfer on Chain 97 when owner wallet is connected.</li>
                </ul>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="font-semibold text-zinc-950 dark:text-white">
                  Tab 03 &amp; Tab 04: Verification, Anchoring &amp; Sybil
                </p>
                <ul className="mt-1.5 space-y-1">
                  <li><strong>Strict Bypass Guard:</strong> Default is Smart Fallback; turn ON for Fail-Closed IP protection.</li>
                  <li><strong>Echo &amp; 3-Flow Benchmark:</strong> If Nym is offline, Mixnet shows &quot;-&quot; and Clearnet Fallback Only (never faked).</li>
                  <li><strong>Summary Strip:</strong> Green when fully verified; Amber when Nym is offline/partial (exports as incomplete).</li>
                  <li><strong>Verify Last JSON / Uploaded .json:</strong> Checks canonical SHA-256 integrity against tampering.</li>
                  <li><strong>Anchor Certificate (Chain 97):</strong> Optional BSC Testnet deploy and hash anchoring via AuditRegistry.sol.</li>
                  <li><strong>Sybil Proof (Tab 04):</strong> Local Semaphore v4 nullifier prototype (no on-chain verifier deployed yet).</li>
                </ul>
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
                    Why do Exchange Links and Activity Window show Optional History Trace?
                  </p>
                  <p className="mt-1">
                    Live BNB Chain RPC nodes only store current balances and nonce, not full historical transaction lists. Adding a free BscScan / Etherscan v2 API key in Settings unlocks full historical clustering and exchange link checks.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-zinc-200/80 pt-4 dark:border-white/[0.07]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  What&apos;s Next on the Roadmap
                </p>
                <div className="rounded-xl border border-sky-500/20 bg-sky-500/[0.05] p-3.5">
                  <p className="font-semibold text-sky-700 dark:text-sky-300">
                    Full AnomaPay Shielded Relayer Settlement
                  </p>
                  <p className="mt-1">
                    Connect the generated PayAddress directly to live Anoma relayer infrastructure for automated, zero-link cross-wallet transfers.
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3.5">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                    Multichain Wallet Hygiene &amp; Sybil Revoke
                  </p>
                  <p className="mt-1">
                    Expand beyond BNB Chain to Arbitrum, Base, Optimism, and Ethereum, combining exposure audits, token approval revokes, and guided clean migrations.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-3.5">
                  <p className="font-semibold text-amber-700 dark:text-amber-300">
                    On-Chain Semaphore v4 ZK Verifier
                  </p>
                  <p className="mt-1">
                    Deploy an on-chain Semaphore verifier contract so fresh private wallets can prove unique human reputation without revealing their previous address.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-zinc-200/80 px-6 py-3.5 dark:border-white/[0.07]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-zinc-950 px-5 py-2 text-xs font-semibold text-white transition-all hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Got it, start using Unlinked
          </button>
        </div>
      </div>
    </div>
  );
}
