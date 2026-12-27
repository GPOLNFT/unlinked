export type NetworkId = "bsc-mainnet" | "bsc-testnet";

export type DataSourceMode = "live-rpc" | "bscscan-live" | "demo-sample";

export type RiskLevel = "Critical" | "High" | "Moderate" | "Low";

export interface TokenHolding {
  symbol: string;
  name: string;
  balance: string;
  usdValue: number | null;
  contractAddress: string;
}

export interface LinkedWalletNode {
  id: string;
  address: string;
  label: string;
  role: "target" | "cex" | "funder" | "cluster" | "fresh";
  txCount: number;
  direction: "inbound" | "outbound" | "bidirectional" | "self";
  riskNote: string;
}

export interface ExposureFactor {
  id: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  points: number;
  summary: string;
}

export type NetworkProtectionStatus =
  | "mixnet-verified"
  | "partial-protection"
  | "clearnet";

export interface ExposureReport {
  address: string;
  network: NetworkId;
  dataMode: DataSourceMode;
  scannedViaMixnet: boolean;
  networkProtection?: NetworkProtectionStatus;
  routeBreakdown?: {
    balance: "mixnet" | "clearnet";
    nonce: "mixnet" | "clearnet";
    code: "mixnet" | "clearnet";
    stablecoins: "mixnet" | "partial" | "clearnet" | "skipped";
  };
  timestamp: string;
  exposureScore: number; // 0 (private) to 100 (fully exposed)
  riskLevel: RiskLevel;
  bnbBalance: string;
  bnbUsdPrice: number | null;
  estimatedUsd: number | null;
  dataCoverage: string;
  txCount: number;
  isContract: boolean;
  tokenHoldings: TokenHolding[];
  cexLinks: string[];
  timezoneInference: {
    likelyRegion: string;
    utcOffset: string;
    sleepWindowUtc: string;
    confidence: "High" | "Medium" | "Low";
  };
  sybilAssessment: {
    status: "Activity Threshold Met" | "Sybil Risk" | "New / Unproven";
    clusterSize: number;
    note: string;
  };
  linkedWallets: LinkedWalletNode[];
  factors: ExposureFactor[];
}

export interface RoutingFlowEntry {
  id: string;
  timestamp: string;
  flowName: string;
  endpoint: string;
  route: "mixnet" | "clearnet" | "blocked";
  latencyMs: number;
  status: "ok" | "blocked-bypass" | "fallback" | "error";
  note: string;
}

export interface LatencyBenchmarkRow {
  flowName: string;
  method: string;
  clearnetMs: number | null;
  mixnetMs: number | null;
  mixnetVerified?: boolean;
  status: string;
}

export interface AntiLeakEvaluation {
  safe: boolean;
  scorePenalty: number;
  warnings: string[];
  recommendations: string[];
  suggestedChunks: string[];
  suggestedDelaysMinutes: number[];
}
