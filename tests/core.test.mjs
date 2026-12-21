import test from "node:test";
import assert from "node:assert/strict";
import { isAddress } from "viem";
import { evaluateMigrationPlan } from "../src/lib/anti-leak.ts";
import { routedFetch } from "../src/lib/nym-router.ts";
import {
  buildCleanUsersGroup,
  claimNullifierOnce,
  createCleanReputationIdentity,
  deriveNullifierHash,
} from "../src/lib/sybil-proof.ts";

test("all demo wallet addresses are valid EIP-55 checksummed EVM addresses", () => {
  const demoAddresses = [
    "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
    "0x4b2190C8E1124f9b7D002A34890e7712C91a2B10",
    "0x9f0271B44a90E112c38d8a1044e20911f8843C11",
  ];

  for (const addr of demoAddresses) {
    assert.equal(isAddress(addr), true, `Expected valid checksum address: ${addr}`);
  }
});

test("anti-leak guard blocks direct gas funding, 1-chunk exits, and sub-15m delays", () => {
  const unsafe = evaluateMigrationPlan({
    totalAmountBnb: 1.5,
    splitCount: 1,
    minDelayMinutes: 5,
    fundGasFromOldWallet: true,
    useMixnetForBroadcast: false,
  });

  assert.equal(unsafe.safe, false);
  assert.equal(unsafe.warnings.length, 3);
  assert.ok(unsafe.scorePenalty >= 91);

  const safe = evaluateMigrationPlan({
    totalAmountBnb: 1.5,
    splitCount: 3,
    minDelayMinutes: 30,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });

  assert.equal(safe.safe, true);
  assert.equal(safe.warnings.length, 0);
  assert.equal(safe.suggestedChunks.length, 3);
  const sum = safe.suggestedChunks.reduce((acc, v) => acc + Number.parseFloat(v), 0);
  assert.ok(Math.abs(sum - 1.5) < 0.001, `Split chunks must sum to 1.5, got ${sum}`);
});

test("nym-router fails closed and logs blocked route when Strict Bypass Guard is ON", async () => {
  const logs = [];
  await assert.rejects(
    () =>
      routedFetch(
        "https://bsc-dataseed.binance.org/",
        { method: "POST" },
        {
          flowName: "Test Bypass Guard",
          preferMixnet: true,
          strictBypassGuard: true,
          skipAutoConnect: true,
          onLog: (entry) => logs.push(entry),
        }
      ),
    /Bypass Guard blocked clearnet fallback/
  );

  assert.equal(logs.length, 1);
  assert.equal(logs[0].route, "blocked");
  assert.equal(logs[0].status, "blocked-bypass");
});

test("semaphore identity commitment & nullifier derivation reject reuse deterministically", async () => {
  const id = createCleanReputationIdentity("random-test-seed-01");
  const group = buildCleanUsersGroup(id.commitment);
  assert.equal(group.size, 5);

  const n1 = await deriveNullifierHash(id.commitment, "bnb-clean-human-v1");
  const n2 = await deriveNullifierHash(id.commitment, "bnb-clean-human-v1");
  assert.equal(n1, n2);

  const first = claimNullifierOnce([], n1);
  assert.equal(first.accepted, true);
  assert.equal(first.nextUsed.length, 1);

  const second = claimNullifierOnce(first.nextUsed, n2);
  assert.equal(second.accepted, false);
  assert.equal(second.nextUsed.length, 1);
});
