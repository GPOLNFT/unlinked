import test from "node:test";
import assert from "node:assert/strict";
import { evaluateMigrationPlan } from "../src/lib/anti-leak.ts";

test("anti-leak: safe plan with 3 splits, 30m delay, no old gas, mixnet ON has 0 warnings", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 2.5,
    splitCount: 3,
    minDelayMinutes: 30,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.safe, true);
  assert.equal(res.scorePenalty, 0);
  assert.equal(res.warnings.length, 0);
  assert.equal(res.recommendations.length, 0);
});

test("anti-leak: funding gas from old wallet adds +45 penalty and marks unsafe", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 1.0,
    splitCount: 3,
    minDelayMinutes: 30,
    fundGasFromOldWallet: true,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.safe, false);
  assert.equal(res.scorePenalty, 45);
  assert.ok(res.warnings.some((w) => w.includes("CRITICAL LEAK")));
});

test("anti-leak: 1-chunk migration with positive amount adds +28 penalty", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 0.5,
    splitCount: 1,
    minDelayMinutes: 20,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.safe, false);
  assert.equal(res.scorePenalty, 28);
  assert.ok(res.warnings.some((w) => w.includes("AMOUNT CORRELATION")));
});

test("anti-leak: 1-chunk migration with 0 BNB does not trigger amount correlation penalty", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 0,
    splitCount: 1,
    minDelayMinutes: 20,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.safe, true);
  assert.equal(res.scorePenalty, 0);
});

test("anti-leak: minDelayMinutes < 15 adds +18 penalty", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 1.0,
    splitCount: 3,
    minDelayMinutes: 14,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.safe, false);
  assert.equal(res.scorePenalty, 18);
  assert.ok(res.warnings.some((w) => w.includes("TIMING CORRELATION")));
});

test("anti-leak: exact boundary minDelayMinutes = 15 passes timing check", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 1.0,
    splitCount: 2,
    minDelayMinutes: 15,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.safe, true);
  assert.equal(res.scorePenalty, 0);
});

test("anti-leak: mixnet OFF adds recommendation without marking plan unsafe", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 1.0,
    splitCount: 3,
    minDelayMinutes: 30,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: false,
  });
  assert.equal(res.safe, true);
  assert.equal(res.scorePenalty, 0);
  assert.equal(res.recommendations.length, 1);
  assert.ok(res.recommendations[0].includes("Nym Mixnet is currently OFF"));
});

test("anti-leak: all three risk flags combine to 91 penalty", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 3.0,
    splitCount: 1,
    minDelayMinutes: 0,
    fundGasFromOldWallet: true,
    useMixnetForBroadcast: false,
  });
  assert.equal(res.safe, false);
  assert.equal(res.scorePenalty, 45 + 28 + 18);
  assert.equal(res.warnings.length, 3);
  assert.equal(res.recommendations.length, 4);
});

for (const [amount, splits] of [
  [0.1234, 2],
  [1.0, 3],
  [4.5678, 4],
  [10.0, 5],
  [25.5, 6],
]) {
  test(`anti-leak invariant: ${splits} chunks for ${amount} BNB always sum to total`, () => {
    const res = evaluateMigrationPlan({
      totalAmountBnb: amount,
      splitCount: splits,
      minDelayMinutes: 25,
      fundGasFromOldWallet: false,
      useMixnetForBroadcast: true,
    });
    assert.equal(res.suggestedChunks.length, splits);
    const total = res.suggestedChunks.reduce((acc, s) => acc + Number.parseFloat(s), 0);
    assert.ok(Math.abs(total - amount) < 0.001, `Expected ${amount}, got ${total}`);
    for (const chunk of res.suggestedChunks) {
      assert.ok(Number.parseFloat(chunk) >= 0);
    }
  });
}

test("anti-leak invariant: suggestedDelaysMinutes are strictly increasing", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 5.0,
    splitCount: 5,
    minDelayMinutes: 20,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.suggestedDelaysMinutes.length, 5);
  for (let i = 1; i < res.suggestedDelaysMinutes.length; i++) {
    assert.ok(
      res.suggestedDelaysMinutes[i] > res.suggestedDelaysMinutes[i - 1],
      `Expected delay[${i}] > delay[${i - 1}]`
    );
  }
});

test("anti-leak: splitCount <= 0 clamps safely to 1 chunk", () => {
  const res = evaluateMigrationPlan({
    totalAmountBnb: 1.25,
    splitCount: 0,
    minDelayMinutes: 30,
    fundGasFromOldWallet: false,
    useMixnetForBroadcast: true,
  });
  assert.equal(res.suggestedChunks.length, 1);
  assert.equal(res.suggestedChunks[0], "1.2500");
});
