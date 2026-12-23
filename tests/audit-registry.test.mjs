import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  AUDIT_REGISTRY_ABI,
  AUDIT_REGISTRY_BYTECODE,
  encodeAnchorCertificateData,
  encodeAuditRegistryDeployData,
  normalizeBytes32Hash,
} from "../src/lib/audit-registry.ts";

const benchmarkJson = JSON.parse(
  fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/rpc-benchmark-data.json"),
    "utf8"
  )
);

test("audit-registry: compiled bytecode is non-empty 0x-prefixed hex", () => {
  assert.ok(AUDIT_REGISTRY_BYTECODE.startsWith("0x"));
  assert.ok(AUDIT_REGISTRY_BYTECODE.length > 500);
});

test("audit-registry: ABI exposes anchorCertificate and isAnchored", () => {
  const names = AUDIT_REGISTRY_ABI.filter((x) => x.type === "function").map((x) => x.name);
  assert.ok(names.includes("anchorCertificate"));
  assert.ok(names.includes("isAnchored"));
});

test("audit-registry: normalizeBytes32Hash accepts 0x-prefixed and bare 64-hex digests", () => {
  const raw = "A".repeat(64);
  assert.equal(normalizeBytes32Hash(raw), `0x${"a".repeat(64)}`);
  assert.equal(normalizeBytes32Hash(`0x${raw}`), `0x${"a".repeat(64)}`);
});

test("audit-registry: normalizeBytes32Hash rejects short or non-hex digests", () => {
  assert.throws(() => normalizeBytes32Hash("0x1234"), /32-byte hex/);
  assert.throws(() => normalizeBytes32Hash("z".repeat(64)), /32-byte hex/);
});

test("audit-registry: encodeAuditRegistryDeployData matches compiled bytecode", () => {
  const deployData = encodeAuditRegistryDeployData();
  assert.equal(deployData, AUDIT_REGISTRY_BYTECODE);
});

test("audit-registry: encodeAnchorCertificateData produces valid ABI calldata", () => {
  const calldata = encodeAnchorCertificateData({
    contentHash: `0x${"1".repeat(64)}`,
    certificateId: "cert-123",
    mixnetVerified: true,
  });
  assert.ok(calldata.startsWith("0x"));
  assert.ok(calldata.length > 138);
});

test("audit-registry: encodeAnchorCertificateData rejects empty certificateId", () => {
  assert.throws(
    () =>
      encodeAnchorCertificateData({
        contentHash: `0x${"1".repeat(64)}`,
        certificateId: "   ",
        mixnetVerified: false,
      }),
    /Certificate ID is required/
  );
});

test("rpc-benchmark-data: contains 8 probed endpoints with valid summary counts", () => {
  assert.equal(benchmarkJson.totalEndpoints, 8);
  assert.equal(benchmarkJson.results.length, 8);
  const reachable = benchmarkJson.results.filter((r) => r.reachable).length;
  assert.equal(reachable, benchmarkJson.reachableCount);
  assert.ok(reachable >= 1);
});

test("rpc-benchmark-data: every reachable endpoint has non-negative medianMs", () => {
  for (const row of benchmarkJson.results) {
    if (row.reachable) {
      assert.equal(typeof row.medianMs, "number");
      assert.ok(row.medianMs >= 0);
    } else {
      assert.equal(row.medianMs, null);
    }
  }
});

test("rpc-benchmark-data: cloudflareEdgeCount matches reachable Cloudflare endpoints", () => {
  const cfReachable = benchmarkJson.results.filter(
    (r) => r.reachable && String(r.edgeProxy).toLowerCase().includes("cloudflare")
  ).length;
  assert.equal(cfReachable, benchmarkJson.cloudflareEdgeCount);
  assert.ok(cfReachable >= 1);
});

test("audit-registry: encodeAnchorCertificateData differs when mixnetVerified toggles", () => {
  const dTrue = encodeAnchorCertificateData({
    contentHash: `0x${"2".repeat(64)}`,
    certificateId: "cert-xyz",
    mixnetVerified: true,
  });
  const dFalse = encodeAnchorCertificateData({
    contentHash: `0x${"2".repeat(64)}`,
    certificateId: "cert-xyz",
    mixnetVerified: false,
  });
  assert.notEqual(dTrue, dFalse);
});

test("audit-registry: normalizeBytes32Hash trims surrounding whitespace", () => {
  const raw = `  0x${"f".repeat(64)}  `;
  assert.equal(normalizeBytes32Hash(raw), `0x${"f".repeat(64)}`);
});
