import { encodeFunctionData, formatUnits, getAddress, isAddress } from "viem";
import type {
  ExposureFactor,
  ExposureReport,
  LinkedWalletNode,
  NetworkId,
  NetworkProtectionStatus,
  RiskLevel,
  RoutingFlowEntry,
  TokenHolding,
} from "./types";

export function computeNetworkProtection(
  routes: Array<"mixnet" | "clearnet">
): NetworkProtectionStatus {
  if (routes.length === 0) return "clearnet";
  const mixnetCount = routes.filter((r) => r === "mixnet").length;
  if (mixnetCount === routes.length) return "mixnet-verified";
  if (mixnetCount > 0) return "partial-protection";
  return "clearnet";
}

export const RPC_POOLS: Record<NetworkId, string[]> = {
  "bsc-mainnet": [
    "https://bsc-dataseed1.ninicoin.io/",
    "https://bsc-dataseed1.defibit.io/",
    "https://bsc-dataseed.binance.org/",
  ],
  "bsc-testnet": [
    "https://data-seed-prebsc-1-s1.binance.org:8545/",
    "https://bsc-testnet-rpc.publicnode.com",
  ],
};

const BSC_MAINNET_TOKENS = [
  {
    symbol: "USDT",
    name: "Tether USD",
    address: "0x55d398326f99059fF775485246999027B3197955",
    decimals: 18,
    usdPrice: 1,
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
    decimals: 18,
    usdPrice: 1,
  },
  {
    symbol: "FDUSD",
    name: "First Digital USD",
    address: "0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409",
    decimals: 18,
    usdPrice: 1,
  },
];

// Known public CEX hot wallets on BSC for optional BscScan txlist correlation
export const KNOWN_CEX_WALLETS: Record<string, string> = {
  "0x8894e0a0c962cb723c1976a4421c95949be2d4e3": "Binance Hot Wallet 6",
  "0xe2fc31f812a9b9b35734c21057272c26e25c550a": "Binance Hot Wallet 7",
  "0xf977814e90da44bfa03b6295a0616a897441acec": "Binance Hot Wallet 8",
  "0x28c6c06298d514db089934071355e5743bf21d60": "Binance Hot Wallet 14",
  "0x21a31ee1afc51d94c2efccaa2092ad1028285549": "Binance Hot Wallet 15",
  "0xa180fe01b906a1be37be6c534a3300785b20d947": "OKX Hot Wallet",
  "0xf89d7b9c864f589bbf53a82105107622b35eaa40": "Bybit Hot Wallet",
};

const BALANCE_OF_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

async function jsonRpcCall(
  rpcUrls: string[],
  method: string,
  params: unknown[],
  options: {
    flowName: string;
    preferMixnet: boolean;
    strictBypassGuard: boolean;
    onLog?: (entry: RoutingFlowEntry) => void;
  }
): Promise<{ result: string; route: "mixnet" | "clearnet" }> {
  let lastError: Error | null = null;
  const { routedFetch } = await import("./nym-router");
  for (const rpcUrl of rpcUrls) {
    try {
      const { response, route } = await routedFetch(
        rpcUrl,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            method,
            params,
            id: 1,
          }),
        },
        options
      );

      if (!response.ok) {
        throw new Error(`RPC error (${response.status})`);
      }

      const data = (await response.json()) as {
        result?: string;
        error?: { message?: string };
      };

      if (data.error) {
        throw new Error(data.error.message ?? "Unknown RPC error");
      }

      return { result: data.result ?? "0x0", route };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error("Unknown RPC failure");
      // If Strict Bypass Guard blocked the request, do not retry other endpoints
      if (lastError.message.includes("Bypass Guard")) {
        throw lastError;
      }
    }
  }
  throw lastError ?? new Error("All BNB Chain RPC endpoints failed.");
}

export function getRiskLevel(score: number): RiskLevel {
  if (score >= 75) return "Critical";
  if (score >= 50) return "High";
  if (score >= 25) return "Moderate";
  return "Low";
}

interface BscScanTx {
  from: string;
  to: string;
  timeStamp: string;
  value: string;
}

export function inferTimezoneFromTimestamps(timestamps: number[]) {
  if (timestamps.length < 5) {
    return {
      likelyRegion: "Insufficient history for timezone lock",
      utcOffset: "N/A",
      sleepWindowUtc: "Need 5+ transactions",
      confidence: "Low" as const,
    };
  }

  const hourCounts = new Array<number>(24).fill(0);
  for (const ts of timestamps) {
    const hour = new Date(ts * 1000).getUTCHours();
    hourCounts[hour] += 1;
  }

  // Find quietest 6-hour consecutive window as probable sleep window
  let minSum = Infinity;
  let sleepStart = 0;
  for (let start = 0; start < 24; start++) {
    let sum = 0;
    for (let offset = 0; offset < 6; offset++) {
      sum += hourCounts[(start + offset) % 24];
    }
    if (sum < minSum) {
      minSum = sum;
      sleepStart = start;
    }
  }

  const sleepEnd = (sleepStart + 6) % 24;
  // Assume typical sleep starts around 00:00-01:00 local time
  let offsetHours = 1 - sleepStart;
  if (offsetHours > 12) offsetHours -= 24;
  if (offsetHours < -12) offsetHours += 24;
  const sign = offsetHours >= 0 ? "+" : "";

  const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return {
    likelyRegion:
      offsetHours >= 1 && offsetHours <= 4
        ? "Europe / MENA"
        : offsetHours >= 5 && offsetHours <= 9
          ? "Asia"
          : "Americas / Atlantic",
    utcOffset: `UTC${sign}${offsetHours}`,
    sleepWindowUtc: `${pad(sleepStart)} - ${pad(sleepEnd)} UTC`,
    confidence: timestamps.length >= 20 ? ("High" as const) : ("Medium" as const),
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms)
    ),
  ]);
}

async function fetchLiveBnbUsdPrice(options: {
  preferMixnet: boolean;
  strictBypassGuard: boolean;
  onLog?: (entry: RoutingFlowEntry) => void;
}): Promise<number | null> {
  try {
    const { routedFetch } = await import("./nym-router");
    const { response } = await withTimeout(
      routedFetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=binancecoin&vs_currencies=usd",
        { method: "GET" },
        { ...options, flowName: "CoinGecko BNB/USD Price" }
      ),
      16000,
      "CoinGecko price"
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { binancecoin?: { usd?: number } };
    const price = data.binancecoin?.usd;
    return typeof price === "number" && Number.isFinite(price) ? price : null;
  } catch {
    return null;
  }
}

export async function scanBscWallet(params: {
  address: string;
  network: NetworkId;
  preferMixnet: boolean;
  strictBypassGuard: boolean;
  bscscanApiKey?: string;
  onLog?: (entry: RoutingFlowEntry) => void;
  onProgress?: (label: string, percent: number) => void;
}): Promise<ExposureReport> {
  const {
    address,
    network,
    preferMixnet,
    strictBypassGuard,
    bscscanApiKey,
    onLog,
    onProgress,
  } = params;

  if (!isAddress(address, { strict: false })) {
    throw new Error("Invalid EVM/BSC wallet address format.");
  }

  const normalizedAddress = getAddress(address.toLowerCase());
  const rpcPool = RPC_POOLS[network];
  const rpcOpts = { preferMixnet, strictBypassGuard, onLog };

  onProgress?.(
    preferMixnet
      ? "Routing RPC query through Nym Mixnet..."
      : "Connecting to BNB Chain RPC...",
    20
  );

  const [balRes, nonceRes, codeRes, bnbUsdPrice] = await Promise.all([
    jsonRpcCall(rpcPool, "eth_getBalance", [normalizedAddress, "latest"], {
      ...rpcOpts,
      flowName: "RPC eth_getBalance",
    }),
    jsonRpcCall(rpcPool, "eth_getTransactionCount", [normalizedAddress, "latest"], {
      ...rpcOpts,
      flowName: "RPC eth_getTransactionCount (Nonce)",
    }),
    jsonRpcCall(rpcPool, "eth_getCode", [normalizedAddress, "latest"], {
      ...rpcOpts,
      flowName: "RPC eth_getCode",
    }),
    network === "bsc-mainnet"
      ? fetchLiveBnbUsdPrice(rpcOpts)
      : Promise.resolve(null),
  ]);

  const bnbWei = BigInt(balRes.result || "0x0");
  const bnbFormatted = Number(formatUnits(bnbWei, 18)).toFixed(4);
  const bnbUsd =
    bnbUsdPrice !== null ? Math.round(Number(bnbFormatted) * bnbUsdPrice) : null;
  const txCount = Number.parseInt(nonceRes.result || "0x0", 16);
  const isContract = (codeRes.result ?? "0x").length > 2;

  const mixnetFellBack =
    preferMixnet &&
    !strictBypassGuard &&
    (balRes.route !== "mixnet" || nonceRes.route !== "mixnet" || codeRes.route !== "mixnet");
  const tokenRpcOpts = mixnetFellBack
    ? { ...rpcOpts, preferMixnet: false }
    : rpcOpts;

  onProgress?.("Reading BEP-20 stablecoin balances...", 65);

  const tokenHoldings: TokenHolding[] = [
    {
      symbol: "BNB",
      name: network === "bsc-testnet" ? "Testnet BNB" : "BNB Native",
      balance: bnbFormatted,
      usdValue: bnbUsd,
      contractAddress: "native",
    },
  ];

  let totalUsd: number | null = bnbUsd;
  let stablecoinUsd = 0;
  let failedTokenCount = 0;
  const tokenRoutes: Array<"mixnet" | "clearnet"> = [];

  if (network === "bsc-mainnet") {
    const callData = encodeFunctionData({
      abi: BALANCE_OF_ABI,
      functionName: "balanceOf",
      args: [normalizedAddress as `0x${string}`],
    });

    const tokenChecks = await Promise.allSettled(
      BSC_MAINNET_TOKENS.map(async (token) => {
        const res = await withTimeout(
          jsonRpcCall(
            rpcPool,
            "eth_call",
            [{ to: token.address, data: callData }, "latest"],
            {
              ...tokenRpcOpts,
              flowName: `RPC balanceOf (${token.symbol})`,
            }
          ),
          16000,
          `Token balanceOf (${token.symbol})`
        );
        const raw = BigInt(res.result === "0x" ? "0x0" : res.result);
        const formatted = Number(formatUnits(raw, token.decimals));
        return { token, formatted, route: res.route };
      })
    );

    for (const check of tokenChecks) {
      if (check.status === "rejected") {
        failedTokenCount += 1;
      } else {
        tokenRoutes.push(check.value.route);
        if (check.value.formatted > 0) {
          const { token, formatted } = check.value;
          const usdValue = Math.round(formatted * token.usdPrice);
          stablecoinUsd += usdValue;
          tokenHoldings.unshift({
            symbol: token.symbol,
            name: token.name,
            balance: formatted.toLocaleString("en-US", {
              maximumFractionDigits: 2,
            }),
            usdValue,
            contractAddress: token.address,
          });
        }
      }
    }
    if (totalUsd !== null) {
      totalUsd += stablecoinUsd;
    } else if (stablecoinUsd > 0) {
      totalUsd = stablecoinUsd;
    }
  }

  let dataMode: ExposureReport["dataMode"] = "live-rpc";
  let dataCoverage =
    failedTokenCount > 0
      ? `Live RPC State Only (Partial: ${failedTokenCount}/${BSC_MAINNET_TOKENS.length} stablecoin checks failed)`
      : "Live RPC State Only (Current BNB/Stablecoin Balances & Outbound Nonce)";
  const cexLinks: string[] = [];
  let timezoneInference: ExposureReport["timezoneInference"] = {
    likelyRegion:
      "Unavailable (Requires historical tx timestamps; probabilistic only)",
    utcOffset: "N/A",
    sleepWindowUtc: "Requires optional BscScan key",
    confidence: "Low" as const,
  };

  const linkedWallets: LinkedWalletNode[] = [
    {
      id: "target",
      address: normalizedAddress,
      label: isContract ? "Smart Contract" : "Scanned Wallet",
      role: "target",
      txCount,
      direction: "self",
      riskNote: "Live on-chain state",
    },
  ];

  // Optional BscScan Free Tier txlist enrichment
  if (bscscanApiKey && bscscanApiKey.trim().length > 5) {
    onProgress?.("Fetching historical transactions from BscScan...", 85);
    const chainId = network === "bsc-mainnet" ? 56 : 97;
    const url = `https://api.etherscan.io/v2/api?chainid=${chainId}&module=account&action=txlist&address=${normalizedAddress}&page=1&offset=50&sort=desc&apikey=${encodeURIComponent(bscscanApiKey.trim())}`;
    try {
      const { routedFetch } = await import("./nym-router");
      const { response } = await routedFetch(
        url,
        { method: "GET" },
        { ...rpcOpts, flowName: "BscScan v2 txlist" }
      );
      const json = (await response.json()) as {
        status?: string;
        result?: BscScanTx[] | string;
      };
      if (json.status === "1" && Array.isArray(json.result)) {
        dataMode = "bscscan-live";
        dataCoverage = `Live RPC + BscScan Historical Index (Last ${json.result.length} txs)`;
        const txs = json.result;
        timezoneInference = inferTimezoneFromTimestamps(
          txs.map((t) => Number.parseInt(t.timeStamp, 10)).filter((n) => !Number.isNaN(n))
        );

        const peerMap = new Map<string, { count: number; dir: "inbound" | "outbound" }>();
        const lowerSelf = address.toLowerCase();
        for (const tx of txs) {
          const from = tx.from.toLowerCase();
          const to = (tx.to || "").toLowerCase();
          if (from === lowerSelf && to) {
            peerMap.set(to, {
              count: (peerMap.get(to)?.count ?? 0) + 1,
              dir: "outbound",
            });
          } else if (to === lowerSelf && from) {
            peerMap.set(from, {
              count: (peerMap.get(from)?.count ?? 0) + 1,
              dir: "inbound",
            });
          }
        }

        let idx = 0;
        for (const [peer, info] of peerMap.entries()) {
          const cexName = KNOWN_CEX_WALLETS[peer];
          if (cexName && !cexLinks.includes(cexName)) {
            cexLinks.push(cexName);
          }
          if (idx < 5) {
            linkedWallets.push({
              id: `peer-${idx}`,
              address: peer,
              label: cexName ?? `${peer.slice(0, 6)}...${peer.slice(-4)}`,
              role: cexName ? "cex" : info.dir === "inbound" ? "funder" : "cluster",
              txCount: info.count,
              direction: info.dir,
              riskNote: cexName
                ? "Exchange KYC trail"
                : `${info.count} direct transfers`,
            });
          }
          idx++;
        }
      }
    } catch {
      // Keep live-rpc results if optional BscScan fails
    }
  }

  // Deterministic exposure scoring
  const factors: ExposureFactor[] = [
    {
      id: "base-visibility",
      title: "Public Address Baseline",
      severity: "low",
      points: 8,
      summary:
        "Any public BNB Chain address is readable on-chain without permission or wallet signature.",
    },
  ];
  let score = 8; // Base public ledger visibility

  if (txCount >= 100) {
    score += 28;
    factors.push({
      id: "tx-volume",
      title: `High Outbound Nonce (${txCount} txs)`,
      severity: "high",
      points: 28,
      summary:
        "High outbound EOA nonce (eth_getTransactionCount; excludes inbound transfers) indicates a long public trail.",
    });
  } else if (txCount >= 15) {
    score += 16;
    factors.push({
      id: "tx-volume",
      title: `Moderate Outbound Nonce (${txCount} txs)`,
      severity: "medium",
      points: 16,
      summary:
        "Outbound nonce (eth_getTransactionCount) shows enough activity to inspect frequent counterparties.",
    });
  } else {
    factors.push({
      id: "tx-volume",
      title: `Low Outbound Nonce (${txCount} txs)`,
      severity: "low",
      points: 5,
      summary:
        "Low outbound EOA nonce reduces behavioral fingerprinting (note: inbound-only transfers are not counted by nonce).",
    });
    score += 5;
  }

  if (totalUsd !== null && totalUsd >= 10000) {
    score += 25;
    factors.push({
      id: "balance",
      title: `High Visible Balance (~$${totalUsd.toLocaleString("en-US")})`,
      severity: "critical",
      points: 25,
      summary: "Visible net worth attracts targeted phishing and social engineering.",
    });
  } else if (totalUsd !== null && totalUsd >= 500) {
    score += 12;
    factors.push({
      id: "balance",
      title: `Visible Public Balance (~$${totalUsd.toLocaleString("en-US")})`,
      severity: "medium",
      points: 12,
      summary: "Public token and BNB balances are readable by anyone given the address.",
    });
  } else if (totalUsd === null) {
    factors.push({
      id: "balance-unavailable",
      title: "Live USD Valuation Unavailable",
      severity: "low",
      points: 0,
      summary:
        "BNB/USD price feed was unreachable; native BNB balance is still shown accurately.",
    });
  }

  if (cexLinks.length > 0) {
    score += 30;
    factors.push({
      id: "cex-link",
      title: `Exchange Hot-Wallet Transfer Link (${cexLinks[0]})`,
      severity: "critical",
      points: 30,
      summary:
        "Direct transfer link to a known exchange hot wallet. Does not prove wallet owner identity, but narrows off-chain audit trails.",
    });
  }

  if (timezoneInference.confidence !== "Low") {
    score += 12;
    factors.push({
      id: "timezone",
      title: `Probabilistic Quiet Window (${timezoneInference.utcOffset})`,
      severity: "medium",
      points: 12,
      summary: `Probabilistic activity dip between ${timezoneInference.sleepWindowUtc}. Heuristic only, not physical location.`,
    });
  }

  onProgress?.("Calculating exposure score...", 95);
  const finalScore = Math.min(100, score);
  const allCoreRoutes: Array<"mixnet" | "clearnet"> = [
    balRes.route,
    nonceRes.route,
    codeRes.route,
    ...tokenRoutes,
  ];
  const networkProtection = computeNetworkProtection(allCoreRoutes);
  const stablecoinRouteStatus =
    tokenRoutes.length === 0
      ? ("skipped" as const)
      : tokenRoutes.every((r) => r === "mixnet")
        ? ("mixnet" as const)
        : tokenRoutes.some((r) => r === "mixnet")
          ? ("partial" as const)
          : ("clearnet" as const);

  return {
    address: normalizedAddress,
    network,
    dataMode,
    dataCoverage,
    scannedViaMixnet: networkProtection === "mixnet-verified",
    networkProtection,
    routeBreakdown: {
      balance: balRes.route,
      nonce: nonceRes.route,
      code: codeRes.route,
      stablecoins: stablecoinRouteStatus,
    },
    timestamp: new Date().toISOString(),
    exposureScore: finalScore,
    riskLevel: getRiskLevel(finalScore),
    bnbBalance: bnbFormatted,
    bnbUsdPrice,
    estimatedUsd: totalUsd,
    txCount,
    isContract,
    tokenHoldings,
    cexLinks,
    timezoneInference,
    sybilAssessment:
      txCount >= 15
        ? {
            status: "Activity Threshold Met",
            clusterSize: 1,
            note: "Outbound nonce >= 15 threshold met. Activity history alone does not prove unique human identity (see Tab 04 Sybil Prototype).",
          }
        : {
            status: "New / Unproven",
            clusterSize: 1,
            note: "Low transaction count. Fresh wallets without a reputation proof risk being flagged as bots.",
          },
    linkedWallets,
    factors,
  };
}
