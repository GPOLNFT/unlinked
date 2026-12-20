import {
  createUserKeyringFromIkm,
  getPayAddressFromKeyring,
  getUserPublicKeysFromKeyring,
  initSdk,
  isValidPayAddress,
  type UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { toHex } from "@anomaorg/anoma-app-sdk/primitives";

export interface AnomaShieldedBundle {
  payAddress: string;
  isValidPayAddress: boolean;
  encryptionPublicKey: string;
  authorizationVerifyingKey: string;
  nullifierCommitment: string;
  chunks: { amountBnb: string; delayMinutes: number }[];
  createdAt: string;
}

let sdkInitialized = false;

async function ensureAnomaSdk() {
  if (sdkInitialized) return;
  try {
    await initSdk();
  } catch {
    // Some environments auto-initialize or don't require explicit initSdk
  }
  sdkInitialized = true;
}

/**
 * Generates a real AnomaPay UserKeyring & Shielded PayAddress using @anomaorg/anoma-app-sdk
 * for the user's guided privacy migration.
 */
export async function createAnomaShieldedBundle(params: {
  destinationAddress: string;
  chunks: string[];
  delaysMinutes: number[];
}): Promise<AnomaShieldedBundle> {
  await ensureAnomaSdk();

  const seedBytes = new TextEncoder().encode(
    `unlinked:anomapay:${params.destinationAddress}:${Date.now()}`
  );
  const ikm = new Uint8Array(32);
  ikm.set(seedBytes.slice(0, 32));

  const keyring: UserKeyring = createUserKeyringFromIkm(
    ikm,
    "unlinked-anomapay-v1"
  );
  const payAddress = getPayAddressFromKeyring(keyring);
  const pubKeys = getUserPublicKeysFromKeyring(keyring);

  return {
    payAddress,
    isValidPayAddress: isValidPayAddress(payAddress),
    encryptionPublicKey: toHex(
      new Uint8Array(pubKeys.encryptionPublicKey) as Uint8Array<ArrayBuffer>
    ),
    authorizationVerifyingKey: toHex(
      new Uint8Array(pubKeys.authorityPublicKey) as Uint8Array<ArrayBuffer>
    ),
    nullifierCommitment: toHex(
      new Uint8Array(pubKeys.nullifierKeyCommitment) as Uint8Array<ArrayBuffer>
    ),
    chunks: params.chunks.map((amountBnb, idx) => ({
      amountBnb,
      delayMinutes: params.delaysMinutes[idx] ?? (idx + 1) * 30,
    })),
    createdAt: new Date().toISOString(),
  };
}
