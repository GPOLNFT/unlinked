import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPrivacyAuditCertificate,
  canonicalStringify,
  isCertificateComplete,
  routedFetch,
  verifyPrivacyAuditCertificate,
} from "../src/lib/nym-router.ts";

const VALID_ECHO = {
  serviceName: "api.ipify.org (Same-Service Echo)",
  verified: true,
  clearnetIp: "203.0.113.10",
  mixnetIp: "198.51.100.42",
  clearnetLatencyMs: 110,
  mixnetLatencyMs: 1650,
  checkedAt: "2026-12-23T00:00:00.000Z",
  mixnetNote: "Verified",
};

const VALID_BENCHMARKS = [
  { flowName: "Latest Block Height", clearnetMs: 80, mixnetMs: 1100, status: "Both Clearnet & Mixnet Measured" },
  { flowName: "Wallet BNB Balance", clearnetMs: 92, mixnetMs: 420, status: "Both Clearnet & Mixnet Measured" },
  { flowName: "Wallet Nonce / Tx Count", clearnetMs: 88, mixnetMs: 510, status: "Both Clearnet & Mixnet Measured" },
];

const SAMPLE_ENTRIES = [
  {
    id: "entry-1",
    timestamp: "2026-12-23T00:00:01.000Z",
    flowName: "eth_blockNumber",
    endpoint: "https://bsc-dataseed1.ninicoin.io/",
    route: "mixnet",
    latencyMs: 1100,
    status: "ok",
    note: "Routed via Nym",
  },
];

test("canonicalStringify sorts nested keys deterministically", () => {
  const a = canonicalStringify({ z: 1, a: { c: 3, b: 2 }, arr: [{ y: 2, x: 1 }] });
  const b = canonicalStringify({ arr: [{ x: 1, y: 2 }], a: { b: 2, c: 3 }, z: 1 });
  assert.equal(a, b);
  assert.equal(a, '{"a":{"b":2,"c":3},"arr":[{"x":1,"y":2}],"z":1}');
});

test("canonicalStringify handles primitives and null consistently", () => {
  assert.equal(canonicalStringify(null), "null");
  assert.equal(canonicalStringify(42), "42");
  assert.equal(canonicalStringify(true), "true");
  assert.equal(canonicalStringify("hello"), '"hello"');
});

test("isCertificateComplete returns false when echo is null", () => {
  assert.equal(isCertificateComplete(null, VALID_BENCHMARKS), false);
});

test("isCertificateComplete returns false when echo.verified is false", () => {
  assert.equal(
    isCertificateComplete({ ...VALID_ECHO, verified: false }, VALID_BENCHMARKS),
    false
  );
});

test("isCertificateComplete returns false when Echo returns identical clearnet and mixnet IP", () => {
  assert.equal(
    isCertificateComplete(
      { ...VALID_ECHO, mixnetIp: VALID_ECHO.clearnetIp, verified: false },
      VALID_BENCHMARKS
    ),
    false
  );
});

test("isCertificateComplete returns false when benchmarks array is empty", () => {
  assert.equal(isCertificateComplete(VALID_ECHO, []), false);
});

test("isCertificateComplete returns false when any benchmark has null mixnetMs", () => {
  const partial = [
    VALID_BENCHMARKS[0],
    { flowName: "Wallet BNB Balance", clearnetMs: 90, mixnetMs: null, status: "Clearnet Only" },
  ];
  assert.equal(isCertificateComplete(VALID_ECHO, partial), false);
});

test("isCertificateComplete returns false when benchmark status indicates fallback instead of mixnet", () => {
  const fallbackBench = [
    { ...VALID_BENCHMARKS[0], status: "Clearnet Fallback Only (Mixnet Offline)" },
    VALID_BENCHMARKS[1],
    VALID_BENCHMARKS[2],
  ];
  assert.equal(isCertificateComplete(VALID_ECHO, fallbackBench), false);
});

test("isCertificateComplete returns true when echo is verified and all benchmarks have mixnetMs", () => {
  assert.equal(isCertificateComplete(VALID_ECHO, VALID_BENCHMARKS), true);
});

test("buildPrivacyAuditCertificate marks status complete when echo + benchmarks are complete", async () => {
  const { certificate, markdown } = await buildPrivacyAuditCertificate({
    entries: SAMPLE_ENTRIES,
    echo: VALID_ECHO,
    benchmarks: VALID_BENCHMARKS,
    strictBypassGuard: true,
    mixnetStatus: "connected",
  });
  assert.equal(certificate.status, "complete");
  assert.equal(certificate.attestationType, "self-issued-unsigned");
  assert.ok(certificate.contentHash.startsWith("0x"));
  assert.equal(certificate.contentHash.length, 66);
  assert.ok(markdown.includes(certificate.certificateId));
  assert.ok(markdown.includes(certificate.contentHash));
});

test("buildPrivacyAuditCertificate marks status incomplete when echo is missing", async () => {
  const { certificate } = await buildPrivacyAuditCertificate({
    entries: SAMPLE_ENTRIES,
    echo: null,
    benchmarks: VALID_BENCHMARKS,
    strictBypassGuard: true,
    mixnetStatus: "disconnected",
  });
  assert.equal(certificate.status, "incomplete");
});

test("verifyPrivacyAuditCertificate passes on unmodified certificate", async () => {
  const { certificate } = await buildPrivacyAuditCertificate({
    entries: SAMPLE_ENTRIES,
    echo: VALID_ECHO,
    benchmarks: VALID_BENCHMARKS,
    strictBypassGuard: true,
    mixnetStatus: "connected",
  });
  const res = await verifyPrivacyAuditCertificate(certificate);
  assert.equal(res.valid, true);
  assert.equal(res.expectedHash, res.actualHash);
});

for (const [label, mutate] of [
  ["entries route", (c) => ({ ...c, entries: [{ ...c.entries[0], route: "clearnet" }] })],
  ["entries latencyMs", (c) => ({ ...c, entries: [{ ...c.entries[0], latencyMs: 1 }] })],
  ["status", (c) => ({ ...c, status: "incomplete" })],
  ["strictBypassGuard", (c) => ({ ...c, strictBypassGuard: false })],
  ["mixnetStatus", (c) => ({ ...c, mixnetStatus: "error" })],
  ["certificateId", (c) => ({ ...c, certificateId: "tampered-id" })],
  ["echo clearnetIp", (c) => ({ ...c, echo: { ...c.echo, clearnetIp: "1.2.3.4" } })],
]) {
  test(`verifyPrivacyAuditCertificate detects tampering in ${label}`, async () => {
    const { certificate } = await buildPrivacyAuditCertificate({
      entries: SAMPLE_ENTRIES,
      echo: VALID_ECHO,
      benchmarks: VALID_BENCHMARKS,
      strictBypassGuard: true,
      mixnetStatus: "connected",
    });
    const tampered = mutate(certificate);
    const res = await verifyPrivacyAuditCertificate(tampered);
    assert.equal(res.valid, false);
    assert.notEqual(res.expectedHash, res.actualHash);
  });
}

test("routedFetch blocks clearnet fallback when forceOffline=true and strictBypassGuard=true", async () => {
  const logs = [];
  await assert.rejects(
    () =>
      routedFetch(
        "https://bsc-dataseed1.ninicoin.io/",
        { method: "POST" },
        {
          flowName: "Guard Block Test",
          preferMixnet: true,
          strictBypassGuard: true,
          forceOffline: true,
          onLog: (e) => logs.push(e),
        }
      ),
    /Bypass Guard blocked clearnet fallback/
  );
  assert.equal(logs.length, 1);
  assert.equal(logs[0].route, "blocked");
  assert.equal(logs[0].status, "blocked-bypass");
});
