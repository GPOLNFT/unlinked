import { Group, Identity } from "@semaphore-protocol/core";

export interface ReputationClaimState {
  commitment: string;
  nullifierHash: string;
  groupRoot: string;
  groupSize: number;
  freshWalletAddress: string;
  oldWalletMasked: string;
  verified: boolean;
  claimedAt: string;
}

/**
 * Generates a real Semaphore v4 Identity commitment & Group Merkle root
 * to demonstrate 1-person-1-claim sybil resistance without linking the old
 * wallet address to the fresh wallet address.
 */
export function createCleanReputationIdentity(secretSeed: string) {
  const identity = new Identity(secretSeed);
  return {
    commitment: identity.commitment.toString(),
    publicKey: identity.publicKey.map((v) => v.toString()),
    identity,
  };
}

export function buildCleanUsersGroup(userCommitment: string) {
  // Seeded with 4 existing verified clean members so the Merkle anonymity set is > 1
  const seedCommitments = [
    new Identity("unlinked-seed-member-1").commitment,
    new Identity("unlinked-seed-member-2").commitment,
    new Identity("unlinked-seed-member-3").commitment,
    new Identity("unlinked-seed-member-4").commitment,
    BigInt(userCommitment),
  ];

  const group = new Group(seedCommitments);
  return {
    root: group.root.toString(),
    size: group.members.length,
  };
}

export async function deriveNullifierHash(
  commitment: string,
  externalScope: string
): Promise<string> {
  const data = new TextEncoder().encode(`${commitment}:${externalScope}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `0x${hex}`;
}

export function claimNullifierOnce(
  usedNullifiers: string[],
  nullifierHash: string
): { accepted: boolean; nextUsed: string[] } {
  if (usedNullifiers.includes(nullifierHash)) {
    return { accepted: false, nextUsed: usedNullifiers };
  }
  return { accepted: true, nextUsed: [...usedNullifiers, nullifierHash] };
}
