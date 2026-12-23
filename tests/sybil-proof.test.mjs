import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCleanUsersGroup,
  claimNullifierOnce,
  createCleanReputationIdentity,
  deriveNullifierHash,
} from "../src/lib/sybil-proof.ts";

test("sybil-proof: createCleanReputationIdentity is deterministic for the same seed", () => {
  const a = createCleanReputationIdentity("seed-alpha-1");
  const b = createCleanReputationIdentity("seed-alpha-1");
  assert.equal(a.commitment, b.commitment);
  assert.deepEqual(a.publicKey, b.publicKey);
});

test("sybil-proof: distinct seeds produce distinct identity commitments", () => {
  const a = createCleanReputationIdentity("seed-alpha-1");
  const b = createCleanReputationIdentity("seed-beta-2");
  assert.notEqual(a.commitment, b.commitment);
});

test("sybil-proof: commitment is a non-empty numeric BigInt string", () => {
  const { commitment } = createCleanReputationIdentity("seed-gamma-3");
  assert.ok(/^\d+$/.test(commitment));
  assert.ok(BigInt(commitment) > 0n);
});

test("sybil-proof: buildCleanUsersGroup returns anonymity set size 5 (4 seeds + user)", () => {
  const { commitment } = createCleanReputationIdentity("seed-group-1");
  const group = buildCleanUsersGroup(commitment);
  assert.equal(group.size, 5);
  assert.ok(/^\d+$/.test(group.root));
});

test("sybil-proof: different user commitments yield different Merkle roots", () => {
  const c1 = createCleanReputationIdentity("user-1").commitment;
  const c2 = createCleanReputationIdentity("user-2").commitment;
  const g1 = buildCleanUsersGroup(c1);
  const g2 = buildCleanUsersGroup(c2);
  assert.notEqual(g1.root, g2.root);
});

test("sybil-proof: deriveNullifierHash returns 32-byte 0x-prefixed hex string", async () => {
  const { commitment } = createCleanReputationIdentity("seed-nullifier-1");
  const hash = await deriveNullifierHash(commitment, "unlinked-bsc-v1");
  assert.ok(/^0x[0-9a-f]{64}$/.test(hash));
});

test("sybil-proof: deriveNullifierHash is deterministic for same commitment and scope", async () => {
  const { commitment } = createCleanReputationIdentity("seed-nullifier-2");
  const h1 = await deriveNullifierHash(commitment, "scope-a");
  const h2 = await deriveNullifierHash(commitment, "scope-a");
  assert.equal(h1, h2);
});

test("sybil-proof: deriveNullifierHash changes when scope changes", async () => {
  const { commitment } = createCleanReputationIdentity("seed-nullifier-3");
  const h1 = await deriveNullifierHash(commitment, "scope-a");
  const h2 = await deriveNullifierHash(commitment, "scope-b");
  assert.notEqual(h1, h2);
});

test("sybil-proof: claimNullifierOnce accepts first claim and returns new array", () => {
  const initial = [];
  const res = claimNullifierOnce(initial, "0xabc123");
  assert.equal(res.accepted, true);
  assert.deepEqual(res.nextUsed, ["0xabc123"]);
  assert.deepEqual(initial, []); // original array not mutated
});

test("sybil-proof: claimNullifierOnce rejects duplicate claim", () => {
  const first = claimNullifierOnce([], "0xabc123");
  const second = claimNullifierOnce(first.nextUsed, "0xabc123");
  assert.equal(second.accepted, false);
  assert.deepEqual(second.nextUsed, ["0xabc123"]);
});

test("sybil-proof: claimNullifierOnce accepts distinct nullifiers sequentially", () => {
  const r1 = claimNullifierOnce([], "0x111");
  const r2 = claimNullifierOnce(r1.nextUsed, "0x222");
  const r3 = claimNullifierOnce(r2.nextUsed, "0x333");
  assert.equal(r1.accepted, true);
  assert.equal(r2.accepted, true);
  assert.equal(r3.accepted, true);
  assert.deepEqual(r3.nextUsed, ["0x111", "0x222", "0x333"]);
});
