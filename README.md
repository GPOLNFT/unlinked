# Unlinked

**Your Wallet. Your Network. Your Privacy.**
Unlinked is a verifiable privacy control center for BNB Chain that detects wallet exposure, routes outbound RPC and explorer traffic through the Nym Mixnet, verifies protection with live network tests, and exports an auditable Privacy Audit Certificate.

- **Detect:** Exposure Scanner (`eth_getBalance`, `eth_getTransactionCount`, `eth_getCode`, BEP-20 `balanceOf`)
- **Protect:** Nym Mixnet (`@nymproject/mix-fetch`) with Smart Fallback default and optional fail-closed Strict Bypass Guard
- **Verify:** Same-service Echo IP comparison + 3-flow BNB Chain RPC benchmark
- **Prove:** Exportable **Privacy Audit Certificate** (`.md` / `.json`)

Live Demo: https://unlinked-bnb.vercel.app/
GitHub Repository: https://github.com/GPOLNFT/unlinked
User Guide & Tool Map: [USER_GUIDE.md](./USER_GUIDE.md) (Plain-English walkthrough of every tab, card, badge, and button)

---

## 60-Second Quickstart & Honest Scope

1. **Tab 01 (`Wallet Audit`):** Paste any BNB Chain address and click **Scan My Wallet**. Smart Fallback is enabled by default so scans still complete if your ISP blocks the Nym gateway.
2. **Tab 02 (`Connection Privacy`):** Click **Verify My Connection** to run Echo IP (`api.ipify.org`), 3-Flow RPC latency, and the 3-Step Bypass Suite, then export and verify your SHA-256 Privacy Audit Certificate.
3. **Tab 03 (`Migration Planner`):** Planning tool only. Plan uneven split chunks, 15+ minute delays, and zero direct gas links until **Migration Plan Checks Passed** turns green.
4. **Top Bar (`Advanced Lab`):** Test single-use Semaphore v4 nullifier protection locally (experimental local prototype).

| Module | Verification Level | Scope Notes |
|---|---|---|
| Exposure Scanner & Multi-RPC Failover | **Live Verified** | Verified via live BSC Mainnet/Testnet RPCs, live CoinGecko price feed, and headless Chromium checks; optional BscScan key unlocks historical clustering |
| Nym Mixnet Tunnel, Bypass Guard & SHA-256 Cert | **Live Verified** | Verified via `@nymproject/mix-fetch`, same-service Echo IP (`clearIp !== mixnetIp`), simulated disconnect Bypass Suite, and canonical SHA-256 verification |
| `AuditRegistry.sol` (Chain ID 97) | **Live Testnet Verified** | Deployed & anchored on BSC Testnet ([Contract](https://testnet.bscscan.com/address/0x069e4bc6e93ae8c136c8ca61247562bf0d7de131), [Anchor Tx](https://testnet.bscscan.com/tx/0x72c067d83d1934f14d53c45816ad5773cdcacaaab70e337c22357da7bb7921f3)) |
| Migration Planner (`03`) + AnomaPay Keyring | **Plan & Local Keyring** | Planning tool only; generates real cryptographic `PayAddress` (`@anomaorg/anoma-app-sdk`); mainnet settlement is not automated |
| Sybil Lab (Beta) (`@semaphore-protocol/core` v4) | **Local Prototype** | Experimental local prototype; real identity commitment, Merkle root, and nullifier check; no on-chain Groth16 verifier deployed yet |

---

## Problem & Solution

Every time a BNB Chain wallet queries a public RPC node or block explorer, the node operator can log the user's home IP address alongside the queried wallet address, linking physical network identity to on-chain wealth and activity. Users who then try to migrate to a fresh wallet often leak their identity anyway through 1:1 amount correlation, rapid timing, or direct gas funding.

Unlinked solves this in a unified workflow:
1. **Wallet Audit (`01`):** Queries BNB Chain RPC (`eth_getBalance`, `eth_getTransactionCount`, `eth_getCode`, BEP-20 `balanceOf`) over Nym Mixnet and computes an Exposure Score (`0-100`, heuristic indicator), linked wallet graph, and optional CEX/timezone heuristics.
2. **Connection Privacy (`02`):** Routes RPC and API calls through `@nymproject/mix-fetch` (with Smart Fallback by default and an optional fail-closed **Strict Bypass Guard**), runs same-service Echo IP comparisons (`api.ipify.org`), benchmarks 3 real BNB Chain RPC flows, and exports a Markdown/JSON Privacy Audit Certificate.
3. **Migration Planner (`03`):** Planning tool only. Guides migration with an **Anti-Leak Guard** (checking direct gas funding, single-chunk 1:1 amounts, and sub-15-minute timing), generates a cryptographic **AnomaPay Shielded Keyring & PayAddress Preview** (`@anomaorg/anoma-app-sdk`), and supports real BSC Testnet demo broadcasts via EIP-1193 (`MetaMask`/`Rabby`).
4. **Sybil Lab (Beta):** Experimental local prototype demonstrating single-use Semaphore v4 identity commitments and nullifier checks (no on-chain Groth16 verifier deployed).

---

## Nym Mixnet Routing Report & Flow Coverage

### Outbound Flow Coverage & Clearnet Exceptions

| Outbound Flow | Route | Guard Behavior | Notes |
|---|---|---|---|
| `eth_getBalance` (BSC Mainnet/Testnet) | `mixnet` | Fail-closed when Strict Guard ON | Routed via `routedFetch` + `@nymproject/mix-fetch` |
| `eth_getTransactionCount` | `mixnet` | Fail-closed when Strict Guard ON | Routed via `routedFetch` + `@nymproject/mix-fetch` |
| `eth_getCode` & BEP-20 `eth_call` | `mixnet` | Fail-closed when Strict Guard ON | Routed via `routedFetch` + `@nymproject/mix-fetch` |
| Optional BscScan v2 `txlist` | `mixnet` | Fail-closed when Strict Guard ON | Only triggered if user provides a free API key |
| Echo IP Check (`api.ipify.org`) | `clearnet` + `mixnet` | Intentional baseline + mixnet leg | Compares observed source IP on the exact same echo service |
| Browser Wallet Tx Broadcast (`window.ethereum`) | `clearnet` (Exception) | Documented clearnet exception | EIP-1193 wallets (MetaMask/Rabby) sign and broadcast via the user's configured wallet RPC |
| Static Next.js Page Assets | `clearnet` (Exception) | Standard HTTPS | Static JS/CSS bundle delivery from Vercel CDN |

### Observed Echo IP & 3-Flow Benchmark (Live Verification on Vercel)

- **Same-Service Echo IP Comparison (`api.ipify.org`):**
  - Clearnet Observed IP: `81.215.xxx.xxx` (Masked Clearnet IP, `296 ms`)
  - Nym Mixnet Exit IP: `85.17.180.151` (`5073 ms`)
- **3-Flow BNB Chain RPC Latency Comparison:**

| Flow | RPC Method | Clearnet (ms) | Mixnet (ms) |
|---|---|---:|---:|
| Latest Block Height | `eth_blockNumber` | 360 | 4860 |
| Wallet BNB Balance | `eth_getBalance` | 98 | 372 |
| Wallet Nonce / Tx Count | `eth_getTransactionCount` | 94 | 700 |

*(Note: Users can re-run live Echo IP, 3-Flow Benchmark, and real fail-closed Bypass Guard tests directly inside the `02 Connection Privacy` tab and download a timestamped `.md` or `.json` report.)*

### Empirical BNB Chain Public RPC Benchmark (`scripts/benchmark-rpcs.mjs`)

To prove why network-level privacy and multi-RPC failover matter on BNB Chain, we probed 8 public BSC mainnet RPC endpoints (`eth_blockNumber`, 3 iterations each): **6/8 endpoints were reachable**, and **2/6 reachable endpoints sit behind Cloudflare edge logging** (`PublicNode BSC` and `1RPC BNB`), while 2 endpoints failed (`LlamaRPC BNB` and `Ankr BSC Public` requiring an API key). Unlinked uses automatic multi-RPC failover across the top reachable providers in `src/lib/scanner.ts`.

| Endpoint | Median Latency | Reachability | Edge / Server |
|---|---:|---|---|
| NiniCoin Seed 1 (`bsc-dataseed1.ninicoin.io`) | 62 ms | 3/3 ok | Direct |
| Defibit Seed 1 (`bsc-dataseed1.defibit.io`) | 64 ms | 3/3 ok | Direct |
| PublicNode BSC (`bsc-rpc.publicnode.com`) | 68 ms | 3/3 ok | Cloudflare |
| Binance Dataseed 1 (`bsc-dataseed.binance.org`) | 69 ms | 3/3 ok | Direct |
| Binance Dataseed 2 (`bsc-dataseed1.binance.org`) | 86 ms | 3/3 ok | Direct |
| 1RPC BNB (`1rpc.io/bnb`) | 480 ms | 3/3 ok | Cloudflare |
| LlamaRPC BNB (`binance.llamarpc.com`) | Unreachable | 0/3 ok | Fetch failed |
| Ankr BSC Public (`rpc.ankr.com/bsc`) | Unreachable | 0/3 ok | API key required |

### On-Chain Audit Registry (`contracts/AuditRegistry.sol`)

Unlinked includes `contracts/AuditRegistry.sol` (`UnlinkedAuditRegistry`, compiled with `solc` 0.9.0 to `src/lib/audit-registry-artifact.json`). Inside `02 Connection Privacy` (`Advanced: BSC Testnet Certificate Anchor`), users can deploy the registry to **BSC Testnet (Chain ID 97)** in 1 click via their connected wallet and anchor the canonical SHA-256 `contentHash` of their Privacy Audit Certificate (`anchorCertificate(bytes32 contentHash, string certificateId, bool mixnetVerified)`) for immutable on-chain timestamping. Note: `mixnetVerified` is a caller-submitted boolean; the contract proves SHA-256 certificate integrity and timestamping on-chain rather than independently attesting Nym network routing.

- **Verified BSC Testnet Contract:** [`0x069e4bc6e93ae8c136c8ca61247562bf0d7de131`](https://testnet.bscscan.com/address/0x069e4bc6e93ae8c136c8ca61247562bf0d7de131)
- **Deploy Transaction:** [`0x6aae4826e8e8ead78c6b907ac67652a6dfa3c3c44acb41faa96c69072e0921c7`](https://testnet.bscscan.com/tx/0x6aae4826e8e8ead78c6b907ac67652a6dfa3c3c44acb41faa96c69072e0921c7)
- **Certificate Anchor Transaction:** [`0x72c067d83d1934f14d53c45816ad5773cdcacaaab70e337c22357da7bb7921f3`](https://testnet.bscscan.com/tx/0x72c067d83d1934f14d53c45816ad5773cdcacaaab70e337c22357da7bb7921f3) (Anchored `contentHash`: `0x0bfb4e9e16ec1e3e90bdc01626aac603f51265f4d84ce177f739332db6a29071`; `mixnetVerified` was `false` on this pre-verification anchor)

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **BNB Chain:** `viem` + BSC Mainnet (`56`) & BSC Testnet (`97`) JSON-RPC + EIP-1193 Wallet Adapter
- **Network Privacy:** `@nymproject/mix-fetch` (Nym Mixnet Sphinx tunnel + fail-closed Bypass Guard)
- **Shielded Keyring Preview:** `@anomaorg/anoma-app-sdk` (UserKeyring & PayAddress derivation)
- **Sybil Prototype:** `@semaphore-protocol/core` (Semaphore v4 Identity & Merkle Group)

## Threat Model & Misuse Risks

- **Primary Threat Addressed:** Public BNB Chain RPC nodes and block explorers observe the caller's IP address alongside queried wallet addresses, enabling off-chain correlation between physical network identity and on-chain balances/history.
- **Smart Fallback Default vs. Strict Bypass Guard:** By default, **Smart Fallback** is enabled so first-time users and restrictive networks can still complete a scan if the Nym gateway times out. Users who require strict fail-closed privacy can toggle **Strict Bypass Guard ON** in `02 Connection Privacy` (which blocks clearnet fallback and logs `blocked-bypass` entries, verified in the 3-Step Bypass Suite).
- **Documented Clearnet Exceptions:** Static Next.js assets load from Vercel CDN over HTTPS, and EIP-1193 wallet transactions (`MetaMask`/`Rabby`) broadcast through the user's configured browser wallet RPC.
- **Defensive Scope & Misuse Boundaries:** Unlinked is a diagnostic, routing-verification, and migration-planning tool using public blockchain state. It does not custody funds, execute automated coin mixing, obfuscate illicit flows, or bypass sanctions/compliance controls.

## Differentiation from Prior Work

- **Vs. Block Explorers (BscScan) & Standard RPC Wallets:** Explorers and standard wallets send every balance/history query over direct clearnet and do not score linkability or verify network separation. Unlinked combines live exposure diagnostics with Nym Mixnet routing and multi-RPC failover.
- **Vs. Generic VPNs:** A VPN shifts trust to a single VPN operator and provides no application-level routing ledger or tamper-evident proof. Unlinked routes RPC traffic through the decentralized Nym Mixnet, verifies exit IP separation on the exact same echo service, tests fail-closed bypass prevention, and exports a canonical SHA-256 audit certificate anchored on BSC Testnet.

## Known Limitations & Prototype Scope

- **Live RPC vs. Historical Indexing:** Out of the box (with zero API keys), live scanning reads on-chain balances, nonce, contract code, and top stablecoins (`USDT`, `USDC`, `FDUSD`). Full historical CEX/timezone clustering requires an optional free BscScan / Etherscan v2 API key in Settings.
- **AnomaPay Module:** Generates a real cryptographic `UserKeyring` and `PayAddress` via `@anomaorg/anoma-app-sdk` as a migration preview; full shielded relayer settlement is outside the zero-cost client demo.
- **Sybil Proof Module:** Uses `@semaphore-protocol/core` v4 to build real identity commitments and Merkle group roots with local nullifier tracking as a prototype; an on-chain Groth16 verifier contract is not deployed in this version.

## What's Next (Roadmap)

- **Full AnomaPay Shielded Relayer Settlement:** Connect the generated `PayAddress` directly to live Anoma relayer settlement for end-to-end shielded transfers without direct wallet links.
- **Multichain Wallet Hygiene:** Expand beyond BNB Chain to Arbitrum, Base, Optimism, and Ethereum, unifying exposure audits, token approval revokes, and guided clean migrations.
- **On-Chain Semaphore ZK Verifier:** Deploy an on-chain Semaphore v4 verifier contract so fresh private wallets can prove unique human reputation without revealing their previous address.

## Running Locally & Testing

```bash
npm install
npm test
npm run build
npm run dev
```

Open `http://localhost:3000`. No paid API keys or mainnet funds are required.

## License

MIT License (see [LICENSE](./LICENSE)).
