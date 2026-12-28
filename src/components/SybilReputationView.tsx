"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Fingerprint,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  buildCleanUsersGroup,
  claimNullifierOnce,
  createCleanReputationIdentity,
  deriveNullifierHash,
  type ReputationClaimState,
} from "@/lib/sybil-proof";
import type { ExposureReport } from "@/lib/types";

interface SybilReputationViewProps {
  report: ExposureReport | null;
}

export function SybilReputationView({ report }: SybilReputationViewProps) {
  const [freshWallet, setFreshWallet] = useState(
    "0x9f0271B44a90E112c38d8a1044e20911f8843C11"
  );
  const [usedNullifiers, setUsedNullifiers] = useState<string[]>([]);
  const [sessionCommitment, setSessionCommitment] = useState<string | null>(null);
  const [claimState, setClaimState] = useState<ReputationClaimState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSybilBlocked = report?.sybilAssessment.status === "Sybil Risk";

  const handleMintProof = async () => {
    setErrorMsg(null);
    if (isSybilBlocked) {
      setErrorMsg(
        "Blocked: The scanned wallet is flagged as a Sybil Risk cluster in this prototype check."
      );
      return;
    }

    const oldSeed = report?.address ?? "0x742d35Cc6634C0532925a3b844Bc454e4438f44e";
    let commitment = sessionCommitment;
    if (!commitment) {
      const randomBytes = new Uint8Array(32);
      crypto.getRandomValues(randomBytes);
      const randomSecret = Array.from(randomBytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      commitment = createCleanReputationIdentity(randomSecret).commitment;
      setSessionCommitment(commitment);
    }
    const group = buildCleanUsersGroup(commitment);
    const nullifierHash = await deriveNullifierHash(commitment, "bnb-clean-human-v1");

    const claim = claimNullifierOnce(usedNullifiers, nullifierHash);
    if (!claim.accepted) {
      setErrorMsg(
        `NullifierAlreadyUsed: This identity already claimed a prototype receipt (${nullifierHash.slice(0, 14)}...). Second claim rejected.`
      );
      return;
    }

    setUsedNullifiers(claim.nextUsed);
    setClaimState({
      commitment,
      nullifierHash,
      groupRoot: group.root,
      groupSize: group.size,
      freshWalletAddress: freshWallet,
      oldWalletMasked: `${oldSeed.slice(0, 6)}...${oldSeed.slice(-4)} (Hidden)`,
      verified: true,
      claimedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="animate-fade-up space-y-8">
      <section className="rounded-3xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-white/[0.08] dark:bg-[#111214] sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-600 dark:text-amber-400">
          Experimental Local Prototype (Advanced Lab)
        </p>
        <h1 className="mt-2.5 text-2xl font-semibold tracking-[-0.03em] text-zinc-950 dark:text-white sm:text-3xl">
          Experimental privacy-preserving activity credentials.
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
          An experimental local prototype exploring Semaphore v4 identity commitments and single-use nullifier checks. No on-chain Groth16 verifier is deployed in this version, and it does not prove unique personhood on-chain.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5 rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
            Generate &amp; Test Single-Use Identity Prototype
          </h2>

          <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-4 text-xs dark:border-white/[0.06] dark:bg-white/[0.02]">
            <p className="text-zinc-500 dark:text-zinc-400">Source Wallet Eligibility</p>
            <p className="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">
              {report
                ? `${report.address.slice(0, 8)}...${report.address.slice(-4)} (${report.sybilAssessment.status})`
                : "No wallet scan selected"}
            </p>
            <p className="mt-1 text-zinc-500 dark:text-zinc-400">
              {report?.sybilAssessment.note ??
                "Scan a wallet in Wallet Audit first, or test the local Semaphore identity prototype below. This does not verify human identity or unique personhood."}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Fresh Destination Wallet to Receive Badge
            </label>
            <input
              type="text"
              value={freshWallet}
              onChange={(e) => setFreshWallet(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 font-mono text-xs text-zinc-950 transition-colors focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-white dark:focus:border-white/25 dark:focus:bg-[#08090A]"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleMintProof}
              className="flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.985] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Fingerprint className="h-4 w-4" />
              {claimState
                ? "Test Double-Claim (Should Reject)"
                : "Generate Semaphore Identity Prototype"}
            </button>

            {usedNullifiers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setUsedNullifiers([]);
                  setSessionCommitment(null);
                  setClaimState(null);
                  setErrorMsg(null);
                }}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-700 transition-all hover:bg-zinc-50 active:scale-[0.985] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
              >
                Reset Demo State
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="animate-fade-up flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#111214]">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
            Semaphore v4 Identity &amp; Group Prototype (Local Nullifier Registry)
          </h2>

          {claimState ? (
            <div className="animate-fade-up mt-4 space-y-3 text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-semibold">
                  Prototype Identity Verified Locally (Local Nullifier Registry, No On-Chain Verifier)
                </span>
              </div>

              <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 font-mono dark:border-white/[0.06] dark:bg-[#08090A]">
                <div>
                  <span className="text-zinc-500">Fresh Wallet: </span>
                  <span className="text-zinc-950 dark:text-white">
                    {claimState.freshWalletAddress}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500">Old Wallet: </span>
                  <span className="text-amber-600 dark:text-amber-300">
                    {claimState.oldWalletMasked}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500">Semaphore Group Root: </span>
                  <span className="break-all text-zinc-700 dark:text-zinc-300">
                    {claimState.groupRoot}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500">Nullifier Hash (1-Time): </span>
                  <span className="break-all text-sky-600 dark:text-sky-300">
                    {claimState.nullifierHash}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500">Simulated Anonymity Set: </span>
                  <span className="text-emerald-600 dark:text-emerald-300">
                    {claimState.groupSize} members (4 seed + local)
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 p-8 text-center dark:border-white/[0.1]">
              <ShieldCheck className="h-8 w-8 text-zinc-400 dark:text-zinc-600" />
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Click &quot;Generate Semaphore Identity Prototype&quot; to generate a Semaphore v4 identity commitment and Merkle group root.
              </p>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-300">
                <Sparkles className="h-3 w-3" />
                Click it a second time to verify that duplicate claims are blocked.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
