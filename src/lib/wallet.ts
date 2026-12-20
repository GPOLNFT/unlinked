import { parseEther } from "viem";

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export const BSC_TESTNET_PARAMS = {
  chainId: "0x61", // 97
  chainName: "BNB Smart Chain Testnet",
  nativeCurrency: {
    name: "tBNB",
    symbol: "tBNB",
    decimals: 18,
  },
  rpcUrls: ["https://data-seed-prebsc-1-s1.binance.org:8545/"],
  blockExplorerUrls: ["https://testnet.bscscan.com"],
};

export function hasInjectedWallet(): boolean {
  return typeof window !== "undefined" && typeof window.ethereum !== "undefined";
}

export async function connectInjectedWallet(): Promise<string> {
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error(
      "No browser wallet detected. Install MetaMask or Rabby to connect and send a live BSC Testnet transaction."
    );
  }

  const accounts = (await window.ethereum.request({
    method: "eth_requestAccounts",
  })) as string[];

  if (!accounts || accounts.length === 0) {
    throw new Error("No wallet account selected.");
  }

  return accounts[0];
}

export async function ensureBscTestnet(): Promise<void> {
  if (!window.ethereum) {
    throw new Error("No browser wallet detected.");
  }

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: BSC_TESTNET_PARAMS.chainId }],
    });
  } catch (err) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [BSC_TESTNET_PARAMS],
      });
    } else {
      throw err;
    }
  }
}

export async function sendBscTestnetTx(params: {
  from: string;
  to: string;
  amountBnb: string;
}): Promise<{ txHash: string; explorerUrl: string }> {
  if (!window.ethereum) {
    throw new Error("No browser wallet detected.");
  }

  await ensureBscTestnet();

  const wei = parseEther(params.amountBnb);
  const valueHex = `0x${wei.toString(16)}`;

  const txHash = (await window.ethereum.request({
    method: "eth_sendTransaction",
    params: [
      {
        from: params.from,
        to: params.to,
        value: valueHex,
      },
    ],
  })) as string;

  return {
    txHash,
    explorerUrl: `https://testnet.bscscan.com/tx/${txHash}`,
  };
}
