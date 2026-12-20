import test from "node:test";
import assert from "node:assert/strict";
import { isAddress } from "viem";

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

test("node crypto generates 32-byte high-entropy IKM seeds", () => {
  const a = new Uint8Array(32);
  const b = new Uint8Array(32);
  crypto.getRandomValues(a);
  crypto.getRandomValues(b);
  assert.notDeepEqual(a, b);
});
