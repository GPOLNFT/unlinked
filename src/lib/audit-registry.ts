import { encodeDeployData, encodeFunctionData, isAddress, type Abi, type Hex } from "viem";
import artifact from "./audit-registry-artifact.json" with { type: "json" };

export const AUDIT_REGISTRY_ABI = artifact.abi as Abi;
export const AUDIT_REGISTRY_BYTECODE = artifact.bytecode as Hex;

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

function getEthereumProvider(): Eip1193Provider {
  if (typeof window === "undefined") {
    throw new Error("Wallet provider is only available in the browser.");
  }
  const eth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
  if (!eth) {
    throw new Error("No EVM wallet detected. Install MetaMask or Rabby to anchor on BSC Testnet.");
  }
  return eth;
}

export function normalizeBytes32Hash(hash: string): Hex {
  const trimmed = hash.trim();
  const clean = trimmed.startsWith("0x") ? trimmed.slice(2) : trimmed;
  if (!/^[0-9a-fA-F]{64}$/.test(clean)) {
    throw new Error("Certificate contentHash must be a valid 32-byte hex SHA-256 digest.");
  }
  return `0x${clean.toLowerCase()}` as Hex;
}

export function encodeAuditRegistryDeployData(): Hex {
  return encodeDeployData({
    abi: AUDIT_REGISTRY_ABI,
    bytecode: AUDIT_REGISTRY_BYTECODE,
  });
}

export function encodeAnchorCertificateData(params: {
  contentHash: string;
  certificateId: string;
  mixnetVerified: boolean;
}): Hex {
  const normalizedHash = normalizeBytes32Hash(params.contentHash);
  if (!params.certificateId.trim()) {
    throw new Error("Certificate ID is required.");
  }
  return encodeFunctionData({
    abi: AUDIT_REGISTRY_ABI,
    functionName: "anchorCertificate",
    args: [normalizedHash, params.certificateId.trim(), params.mixnetVerified],
  });
}

export async function deployAuditRegistry(from: string): Promise<{ txHash: string }> {
  if (!isAddress(from)) {
    throw new Error("Valid connected wallet address is required.");
  }
  const { ensureBscTestnet } = await import("./wallet");
  await ensureBscTestnet();
  const eth = getEthereumProvider();
  const data = encodeAuditRegistryDeployData();
  const txHash = (await eth.request({
    method: "eth_sendTransaction",
    params: [
      {
        from,
        data,
        value: "0x0",
      },
    ],
  })) as string;
  return { txHash };
}

export async function anchorAuditCertificateOnChain(params: {
  contractAddress: string;
  from: string;
  contentHash: string;
  certificateId: string;
  mixnetVerified: boolean;
}): Promise<{ txHash: string }> {
  if (!isAddress(params.contractAddress)) {
    throw new Error("Valid UnlinkedAuditRegistry contract address on BSC Testnet is required.");
  }
  if (!isAddress(params.from)) {
    throw new Error("Valid connected wallet address is required.");
  }
  const { ensureBscTestnet } = await import("./wallet");
  await ensureBscTestnet();
  const eth = getEthereumProvider();
  const data = encodeAnchorCertificateData({
    contentHash: params.contentHash,
    certificateId: params.certificateId,
    mixnetVerified: params.mixnetVerified,
  });
  const txHash = (await eth.request({
    method: "eth_sendTransaction",
    params: [
      {
        from: params.from,
        to: params.contractAddress,
        data,
        value: "0x0",
      },
    ],
  })) as string;
  return { txHash };
}
