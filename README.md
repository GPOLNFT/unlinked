# Unlinked

**Unlinked shows what any stranger can learn from your BNB Chain wallet in 30 seconds, then helps you move to a fresh wallet without leaving a trail.**

## Problem & Solution

Sharing a BNB Chain wallet address once exposes your net worth, transaction history, exchange deposit trails, and likely timezone to anyone with a block explorer. Even worse, users who try to use privacy tools often leak their identity anyway by withdrawing the exact same amount, acting within minutes, funding gas from their old wallet, or querying public RPC nodes from their home IP.

Unlinked solves both halves of this problem in one guided flow:
1. **Exposure Scanner:** Audits any BSC address over live BNB Chain RPC (plus optional free BscScan history) and calculates an Exposure Score (`0-100`), linked wallet cluster graph, exchange trail risk, and timezone fingerprint.
2. **Clean & Unlink Wizard + Anti-Leak Guard:** Guides users to a fresh wallet using uneven split chunks, randomized delays, and zero direct gas funding.
3. **Nym Mixnet & Live Routing Report:** Routes outbound BNB Chain RPC traffic through `@nymproject/mix-fetch` with a fail-closed Bypass Guard, Echo IP comparison, 3-flow latency benchmark, and 1-click Markdown/JSON Routing Report export.
4. **ZK Sybil Reputation Proof (Bonus):** Uses `@semaphore-protocol/core` so clean users moving to a fresh wallet can prove they are real, unique humans without revealing their old address or losing airdrop eligibility.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **BNB Chain:** `viem` + BSC Mainnet & BSC Testnet JSON-RPC (`bsc-dataseed.binance.org` and `data-seed-prebsc-1-s1.binance.org:8545`)
- **Network Privacy:** `@nymproject/mix-fetch` (Nym Mixnet + Bypass Guard + Routing Report)
- **Shielded Migration:** `@anomaorg/anoma-app-sdk` (AnomaPay Shielded Keyring & PayAddress)
- **Sybil Resistance:** `@semaphore-protocol/core` (Semaphore v4 Identity & Merkle Group)

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. No paid API keys or mainnet funds are required.
