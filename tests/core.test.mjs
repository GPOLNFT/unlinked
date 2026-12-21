import test from "node:test";
import assert from "node:assert/strict";
import { isAddress } from "viem";
import { evaluateMigrationPlan } from "../src/lib/anti-leak.ts";
import {
  buildPrivacyAuditCertificate,
  canonicalStringify,
  isCertificateComplete,
  routedFetch,
  verifyPrivacyAuditCertificate,
} from "../src/lib/nym-router.ts";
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

test("nym-router fails closed when Strict Bypass Guard is ON and allows clearnet when OFF", async () => {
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
          forceOffline: true,
          onLog: (entry) => logs.push(entry),
        }
      ),
    /Bypass Guard blocked clearnet fallback/
  );

  assert.equal(logs.length, 1);
  assert.equal(logs[0].route, "blocked");
  assert.equal(logs[0].status, "blocked-bypass");
});

test("canonical Privacy Audit Certificate SHA-256 detects tampering in ledger entries", async () => {
  assert.equal(
    canonicalStringify({ b: 1, a: { d: 2, c: 3 } }),
    '{"a":{"c":3,"d":2},"b":1}'
  );

  assert.equal(isCertificateComplete(null, []), false);
  assert.equal(
    isCertificateComplete(
      {
        serviceName: "api.ipify.org (Same-Service Echo)",
        verified: true,
        clearnetIp: "203.0.113.1",
        mixnetIp: "198.51.100.2",
        clearnetLatencyMs: 120,
        mixnetLatencyMs: 1800,
        checkedAt: "2026-12-21T00:00:00.000Z",
        mixnetNote: "Verified",
      },
      [
        {
          flowName: "Latest Block Height",
          method: "eth_blockNumber",
          clearnetMs: 90,
          mixnetMs: null,
          status: "Clearnet only",
        },
      ]
    ),
    false
  );

  const { certificate } = await buildPrivacyAuditCertificate({
    entries: [
      {
        id: "entry-1",
        timestamp: "2026-12-21T00:00:00.000Z",
        flowName: "RPC eth_blockNumber",
        endpoint: "https://bsc-dataseed.binance.org/",
        route: "mixnet",
        latencyMs: 320,
        status: "ok",
        note: "Routed via Nym Mixnet",
      },
    ],
    echo: {
      serviceName: "api.ipify.org (Same-Service Echo)",
      verified: true,
      clearnetIp: "203.0.113.1",
      mixnetIp: "198.51.100.2",
      clearnetLatencyMs: 120,
      mixnetLatencyMs: 1800,
      checkedAt: "2026-12-21T00:00:00.000Z",
      mixnetNote: "Verified",
    },
    benchmarks: [
      {
        flowName: "Latest Block Height",
        method: "eth_blockNumber",
        clearnetMs: 90,
        mixnetMs: 410,
        status: "Both Clearnet & Mixnet Measured",
      },
      {
        flowName: "Wallet BNB Balance",
        method: "eth_getBalance",
        clearnetMs: 95,
        mixnetMs: 390,
        status: "Both Clearnet & Mixnet Measured",
      },
      {
        flowName: "Wallet Nonce / Tx Count",
        method: "eth_getTransactionCount",
        clearnetMs: 92,
        mixnetMs: 420,
        status: "Both Clearnet & Mixnet Measured",
      },
    ],
    strictBypassGuard: true,
    mixnetStatus: "connected",
  });

  assert.equal(certificate.status, "complete");
  assert.equal(certificate.attestationType, "self-issued-unsigned");

  const validCheck = await verifyPrivacyAuditCertificate(certificate);
  assert.equal(validCheck.valid, true);

  // Tamper with a single entry latency inside entries[]
  const tampered = structuredClone(certificate);
  tampered.entries[0].latencyMs = 999;
  const tamperedCheck = await verifyPrivacyAuditCertificate(tampered);
  assert.equal(tamperedCheck.valid, false);
});

test("semaphore identity commitment & nullifier reuse rejection", async () => {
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
