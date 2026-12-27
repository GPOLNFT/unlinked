import test from "node:test";
import assert from "node:assert/strict";
import { isAddress } from "viem";
import {
  computeNetworkProtection,
  getRiskLevel,
  inferTimezoneFromTimestamps,
  KNOWN_CEX_WALLETS,
  RPC_POOLS,
  scanBscWallet,
} from "../src/lib/scanner.ts";

// --- getRiskLevel boundary tests ---
for (const [score, expected] of [
  [0, "Low"],
  [12, "Low"],
  [24, "Low"],
  [25, "Moderate"],
  [36, "Moderate"],
  [49, "Moderate"],
  [50, "High"],
  [65, "High"],
  [74, "High"],
  [75, "Critical"],
  [87, "Critical"],
  [100, "Critical"],
]) {
  test(`scanner: getRiskLevel(${score}) returns ${expected}`, () => {
    assert.equal(getRiskLevel(score), expected);
  });
}

// --- RPC_POOLS configuration tests ---
test("scanner: RPC_POOLS defines multiple failover endpoints for bsc-mainnet", () => {
  assert.ok(Array.isArray(RPC_POOLS["bsc-mainnet"]));
  assert.ok(RPC_POOLS["bsc-mainnet"].length >= 3);
  for (const url of RPC_POOLS["bsc-mainnet"]) {
    assert.ok(url.startsWith("https://"));
  }
});

test("scanner: RPC_POOLS defines failover endpoints for bsc-testnet", () => {
  assert.ok(Array.isArray(RPC_POOLS["bsc-testnet"]));
  assert.ok(RPC_POOLS["bsc-testnet"].length >= 2);
  for (const url of RPC_POOLS["bsc-testnet"]) {
    assert.ok(url.startsWith("https://"));
  }
});

// --- KNOWN_CEX_WALLETS validation ---
test("scanner: KNOWN_CEX_WALLETS keys are lowercase valid EVM addresses", () => {
  const entries = Object.entries(KNOWN_CEX_WALLETS);
  assert.ok(entries.length >= 5);
  for (const [addr, label] of entries) {
    assert.equal(addr, addr.toLowerCase());
    assert.equal(isAddress(addr, { strict: false }), true);
    assert.ok(label.length > 0);
  }
});

// --- inferTimezoneFromTimestamps tests ---
test("scanner: inferTimezoneFromTimestamps returns Low confidence when < 5 timestamps", () => {
  const res = inferTimezoneFromTimestamps([1700000000, 1700003600, 1700007200]);
  assert.equal(res.confidence, "Low");
  assert.equal(res.utcOffset, "N/A");
  assert.equal(res.sleepWindowUtc, "Need 5+ transactions");
});

test("scanner: inferTimezoneFromTimestamps returns Low confidence for empty array", () => {
  const res = inferTimezoneFromTimestamps([]);
  assert.equal(res.confidence, "Low");
  assert.equal(res.utcOffset, "N/A");
});

test("scanner: inferTimezoneFromTimestamps returns Medium confidence for 5..19 timestamps", () => {
  // Active during 08:00..22:00 UTC, quiet during 00:00..06:00 UTC
  const baseDay = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
  const timestamps = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map(
    (h) => baseDay + h * 3600
  );
  const res = inferTimezoneFromTimestamps(timestamps);
  assert.equal(res.confidence, "Medium");
  assert.notEqual(res.utcOffset, "N/A");
  assert.ok(res.sleepWindowUtc.endsWith("UTC"));
});

test("scanner: inferTimezoneFromTimestamps returns High confidence for >= 20 timestamps", () => {
  const baseDay = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
  const timestamps = [];
  for (let d = 0; d < 2; d++) {
    for (let h = 8; h <= 20; h++) {
      timestamps.push(baseDay + d * 86400 + h * 3600);
    }
  }
  const res = inferTimezoneFromTimestamps(timestamps);
  assert.equal(res.confidence, "High");
  assert.match(res.utcOffset, /^UTC[+-]?\d+$/);
});

test("scanner: inferTimezoneFromTimestamps detects Europe/MENA when quiet window is 23:00-05:00 UTC", () => {
  const baseDay = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
  // Fill every hour except 23, 0, 1, 2, 3, 4
  const timestamps = [];
  for (let h = 5; h <= 22; h++) {
    timestamps.push(baseDay + h * 3600);
  }
  const res = inferTimezoneFromTimestamps(timestamps);
  assert.equal(res.sleepWindowUtc, "23:00 - 05:00 UTC");
  assert.equal(res.utcOffset, "UTC+2");
  assert.equal(res.likelyRegion, "Europe / MENA");
});

test("scanner: inferTimezoneFromTimestamps detects Asia when quiet window is 17:00-23:00 UTC", () => {
  const baseDay = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
  const timestamps = [];
  for (let h = 0; h < 24; h++) {
    if (h < 17 || h >= 23) {
      timestamps.push(baseDay + h * 3600);
    }
  }
  const res = inferTimezoneFromTimestamps(timestamps);
  assert.equal(res.sleepWindowUtc, "17:00 - 23:00 UTC");
  assert.equal(res.utcOffset, "UTC+8");
  assert.equal(res.likelyRegion, "Asia");
});

test("scanner: inferTimezoneFromTimestamps detects Americas/Atlantic when quiet window is 06:00-12:00 UTC", () => {
  const baseDay = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
  const timestamps = [];
  for (let h = 0; h < 24; h++) {
    if (h < 6 || h >= 12) {
      timestamps.push(baseDay + h * 3600);
    }
  }
  const res = inferTimezoneFromTimestamps(timestamps);
  assert.equal(res.sleepWindowUtc, "06:00 - 12:00 UTC");
  assert.equal(res.utcOffset, "UTC-5");
  assert.equal(res.likelyRegion, "Americas / Atlantic");
});

// --- scanBscWallet input validation (negative tests) ---
for (const badAddr of [
  "",
  "0x123",
  "not-an-address",
  "0xGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
  "1234567890123456789012345678901234567890",
  "0x000000000000000000000000000000000000000", // 39 hex chars
  "0x00000000000000000000000000000000000000000", // 41 hex chars
  "0x742d35Cc6634C0532925a3b844Bc454e4438f44", // 39 hex chars
]) {
  test(`scanner: scanBscWallet rejects invalid address "${badAddr}"`, async () => {
    await assert.rejects(
      () =>
        scanBscWallet({
          address: badAddr,
          network: "bsc-mainnet",
          preferMixnet: false,
          strictBypassGuard: false,
        }),
      /Invalid EVM\/BSC wallet address format/
    );
  });
}

test("scanner: KNOWN_CEX_WALLETS includes Binance, OKX, and Bybit labels", () => {
  const labels = Object.values(KNOWN_CEX_WALLETS).join(" ");
  assert.ok(labels.includes("Binance"));
  assert.ok(labels.includes("OKX"));
  assert.ok(labels.includes("Bybit"));
});

for (const [offsetCheck, expectedHour] of [
  [0, "00:00 - 06:00 UTC"],
  [2, "02:00 - 08:00 UTC"],
  [10, "10:00 - 16:00 UTC"],
  [14, "14:00 - 20:00 UTC"],
  [20, "20:00 - 02:00 UTC"],
]) {
  test(`scanner: inferTimezoneFromTimestamps detects quiet window starting at ${offsetCheck}:00 UTC`, () => {
    const baseDay = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
    const timestamps = [];
    for (let h = 0; h < 24; h++) {
      const inQuiet =
        offsetCheck + 6 <= 24
          ? h >= offsetCheck && h < offsetCheck + 6
          : h >= offsetCheck || h < (offsetCheck + 6) % 24;
      if (!inQuiet) {
        timestamps.push(baseDay + h * 3600);
      }
    }
    const res = inferTimezoneFromTimestamps(timestamps);
    assert.equal(res.sleepWindowUtc, expectedHour);
  });
}

for (const threshold of [-1, 0, 24.9, 25, 49.9, 74.9, 100, 150]) {
  test(`scanner: getRiskLevel(${threshold}) returns a valid RiskLevel enum`, () => {
    const level = getRiskLevel(threshold);
    assert.ok(["Low", "Moderate", "High", "Critical"].includes(level));
  });
}

test("scanner: computeNetworkProtection returns mixnet-verified only when all routes are mixnet", () => {
  assert.equal(computeNetworkProtection(["mixnet", "mixnet", "mixnet", "mixnet"]), "mixnet-verified");
});

test("scanner: computeNetworkProtection returns partial-protection when routes are mixed", () => {
  assert.equal(computeNetworkProtection(["mixnet", "clearnet", "mixnet"]), "partial-protection");
  assert.equal(computeNetworkProtection(["mixnet", "clearnet"]), "partial-protection");
});

test("scanner: computeNetworkProtection returns clearnet when no routes use mixnet", () => {
  assert.equal(computeNetworkProtection(["clearnet", "clearnet"]), "clearnet");
  assert.equal(computeNetworkProtection([]), "clearnet");
});
