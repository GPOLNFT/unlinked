import fs from "node:fs";
import path from "node:path";

const BSC_RPCS = [
  { name: "Binance Dataseed 1", url: "https://bsc-dataseed.binance.org/" },
  { name: "Binance Dataseed 2", url: "https://bsc-dataseed1.binance.org/" },
  { name: "Defibit Seed 1", url: "https://bsc-dataseed1.defibit.io/" },
  { name: "NiniCoin Seed 1", url: "https://bsc-dataseed1.ninicoin.io/" },
  { name: "PublicNode BSC", url: "https://bsc-rpc.publicnode.com" },
  { name: "1RPC BNB", url: "https://1rpc.io/bnb" },
  { name: "LlamaRPC BNB", url: "https://binance.llamarpc.com" },
  { name: "Ankr BSC Public", url: "https://rpc.ankr.com/bsc" },
];

async function probeRpc(endpoint) {
  const latencies = [];
  let okCount = 0;
  let lastError = null;
  let blockNumber = null;
  let serverHeader = null;
  let cfRay = false;

  for (let i = 0; i < 3; i++) {
    const start = performance.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(endpoint.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_blockNumber",
          params: [],
          id: i + 1,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      const elapsed = Math.round(performance.now() - start);
      serverHeader = res.headers.get("server") || serverHeader;
      if (res.headers.get("cf-ray")) cfRay = true;

      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        continue;
      }

      const json = await res.json();
      if (json?.result) {
        okCount++;
        latencies.push(elapsed);
        blockNumber = Number.parseInt(json.result, 16);
      } else {
        lastError = json?.error?.message || "Invalid JSON-RPC response";
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error";
    }
  }

  latencies.sort((a, b) => a - b);
  const medianMs =
    latencies.length > 0 ? latencies[Math.floor(latencies.length / 2)] : null;

  return {
    name: endpoint.name,
    url: endpoint.url,
    reachable: okCount > 0,
    successRate: `${okCount}/3`,
    medianMs,
    blockNumber,
    edgeProxy: cfRay ? "Cloudflare (cf-ray)" : serverHeader || "Direct / Unknown",
    lastError: okCount === 3 ? null : lastError,
  };
}

const results = [];
for (const rpc of BSC_RPCS) {
  results.push(await probeRpc(rpc));
}

const summary = {
  measuredAt: new Date().toISOString(),
  totalEndpoints: results.length,
  reachableCount: results.filter((r) => r.reachable).length,
  cloudflareEdgeCount: results.filter((r) => r.edgeProxy.includes("Cloudflare")).length,
  results,
};

const outPath = path.join(process.cwd(), "src", "lib", "rpc-benchmark-data.json");
fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
