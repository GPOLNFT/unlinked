import type { AntiLeakEvaluation } from "./types";

function cryptoRandomUnit(): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / 0xffffffff;
  }
  return 0.5;
}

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
      "Disable old-wallet gas funding. Fund the fresh wallet via a shielded relayer instead."
    );
  }

  if (splitCount <= 1 && totalAmountBnb > 0) {
    scorePenalty += 28;
    warnings.push(
      "AMOUNT CORRELATION: Depositing and withdrawing the exact same amount (1 chunk) lets chain analysts match input to output."
    );
    recommendations.push(
      "Split into 3 or more uneven chunks so amounts never match 1:1."
    );
  }

  if (minDelayMinutes < 15) {
    scorePenalty += 18;
    warnings.push(
      "TIMING CORRELATION: Withdrawing within 15 minutes of deposit narrows the anonymity set dramatically."
    );
    recommendations.push(
      "Spread withdrawals across randomized windows (minimum 15+ minutes apart)."
    );
  }

  if (!useMixnetForBroadcast) {
    recommendations.push(
      "Nym Mixnet is currently OFF: enable Nym Mixnet in the top bar to shield RPC queries. Note that browser wallet (MetaMask) tx broadcast always uses your wallet's own RPC (clearnet exception)."
    );
  }

  // Generate randomized uneven split chunks that sum to totalAmountBnb
  const safeSplits = Math.max(1, splitCount);
  const rawWeights = Array.from(
    { length: safeSplits },
    () => 0.5 + cryptoRandomUnit()
  );
  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0);
  const weights = rawWeights.map((w) => w / weightSum);

  const suggestedChunks = weights.map((w, idx) => {
    if (idx === safeSplits - 1) {
      const priorSum = weights
        .slice(0, safeSplits - 1)
        .reduce((acc, cw) => acc + Number((totalAmountBnb * cw).toFixed(4)), 0);
      return Math.max(0, Number((totalAmountBnb - priorSum).toFixed(4))).toFixed(4);
    }
    return (totalAmountBnb * w).toFixed(4);
  });

  const baseDelay = Math.max(minDelayMinutes, 15);
  const suggestedDelaysMinutes = Array.from({ length: safeSplits }, (_, idx) => {
    const jitter = Math.round(cryptoRandomUnit() * 14);
    return baseDelay * (idx + 1) + idx * 12 + jitter;
  });

  return {
    safe: warnings.length === 0,
    scorePenalty,
    warnings,
    recommendations,
    suggestedChunks,
    suggestedDelaysMinutes,
  };
}
