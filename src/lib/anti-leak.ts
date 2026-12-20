import type { AntiLeakEvaluation } from "./types";

export function evaluateMigrationPlan(params: {
  totalAmountBnb: number;
  splitCount: number;
  minDelayMinutes: number;
  fundGasFromOldWallet: boolean;
  useMixnetForBroadcast: boolean;
}): AntiLeakEvaluation {
  const {
    totalAmountBnb,
    splitCount,
    minDelayMinutes,
    fundGasFromOldWallet,
    useMixnetForBroadcast,
  } = params;

  const warnings: string[] = [];
  const recommendations: string[] = [];
  let scorePenalty = 0;

  if (fundGasFromOldWallet) {
    scorePenalty += 45;
    warnings.push(
      "CRITICAL LEAK: Funding gas for your fresh wallet from the old wallet creates a permanent, direct on-chain link."
    );
    recommendations.push(
      "Disable old-wallet gas funding. Fund the fresh wallet via the shielded relayer / AnomaPay exit instead."
    );
  }

  if (splitCount <= 1 && totalAmountBnb > 0) {
    scorePenalty += 28;
    warnings.push(
      "AMOUNT CORRELATION: Depositing and withdrawing the exact same amount (1 chunk) lets chain analysts match input to output."
    );
    recommendations.push(
      "Split into 3 or more uneven chunks (e.g. 37% / 41% / 22%) so amounts never match 1:1."
    );
  }

  if (minDelayMinutes < 15) {
    scorePenalty += 18;
    warnings.push(
      "TIMING CORRELATION: Withdrawing within 15 minutes of deposit narrows the anonymity set dramatically."
    );
    recommendations.push(
      "Spread withdrawals across randomized windows (minimum 30-90 minutes apart)."
    );
  }

  if (!useMixnetForBroadcast) {
    scorePenalty += 12;
    warnings.push(
      "IP METADATA LEAK: Broadcasting directly over clearnet lets the RPC provider link your home IP to both wallets."
    );
    recommendations.push("Enable Nym Mixnet routing for RPC and relayer calls.");
  }

  // Generate uneven, natural-looking split chunks that sum to totalAmountBnb
  const safeSplits = Math.max(1, splitCount);
  const weights =
    safeSplits === 1
      ? [1]
      : safeSplits === 2
        ? [0.63, 0.37]
        : safeSplits === 3
          ? [0.41, 0.36, 0.23]
          : [0.31, 0.27, 0.24, 0.18];

  const suggestedChunks = weights.slice(0, safeSplits).map((w, idx) => {
    if (idx === safeSplits - 1) {
      const priorSum = weights
        .slice(0, safeSplits - 1)
        .reduce((acc, cw) => acc + Number((totalAmountBnb * cw).toFixed(4)), 0);
      return Math.max(0, Number((totalAmountBnb - priorSum).toFixed(4))).toFixed(4);
    }
    return (totalAmountBnb * w).toFixed(4);
  });

  const suggestedDelaysMinutes = Array.from({ length: safeSplits }, (_, idx) =>
    idx === 0 ? Math.max(minDelayMinutes, 15) : Math.max(minDelayMinutes, 15) * (idx + 1) + idx * 17
  );

  return {
    safe: warnings.length === 0,
    scorePenalty,
    warnings,
    recommendations,
    suggestedChunks,
    suggestedDelaysMinutes,
  };
}
