# Unlinked User Guide & Tool Map

## What Unlinked Does in Plain English

Unlinked is not a wallet. Think of it as a pair of binoculars looking at your BNB Chain address from the outside. It reads only public on-chain data and answers two practical questions: **"What could a stranger learn by inspecting this address?"** and **"How can I leave fewer network and on-chain traces when I use or move funds?"**

Pasting an address is completely safe. Nobody can withdraw funds or sign anything with a public address. Clicking **Connect Wallet** only reads your public address (zero signatures). The only actions that ask for a wallet signature are the optional **Anchor Certificate Hash** in Tab 02 and **Send Live BSC Testnet Tx** in Tab 03, both on BSC Testnet (never real mainnet funds).

---

## Top Bar (Visible on Every Page)

### Visual Navigation & Layout Map

```mermaid
flowchart LR
  Logo["Top Left: Unlinked Logo (Returns to Tab 01)"] --> Nav
  subgraph TopBar["Top Bar (Every Screen)"]
    direction LR
    Net["Network: BSC Mainnet / Testnet"]
    Nym["Nym: ON / Offline"]
    Theme["Light / Dark"]
    Lab["Advanced Lab (Sybil Prototype)"]
    Guide["How to Use"]
    Gear["Settings Gear (BscScan Key)"]
  end
  subgraph Nav["Primary 3-Tab Workflow"]
    direction LR
    T1["01 Wallet Audit"] --> T2["02 Connection Privacy"]
    T2 --> T3["03 Migration Planner"]
  end
```

```text
+---------------------------------------------------------------------------------------------------+
| [Unlinked Logo -> Home]     [BSC Mainnet v] [Nym] [Theme] [Advanced Lab] [How to Use] [Gear]      |
+---------------------------------------------------------------------------------------------------+
|  [ 01 Wallet Audit ]           [ 02 Connection Privacy ]           [ 03 Migration Planner ]       |
+---------------------------------------------------------------------------------------------------+
```

- **Unlinked Logo / Title:** Returns you to the main Wallet Audit screen from any tab.
- **Network Selector:** Switch between `BSC Mainnet` (real BNB Chain) and `BSC Testnet` (test tBNB network).
- **Nym Mixnet (`ON / Offline`):** Toggles routing of outbound RPC and explorer requests through the Nym Mixnet privacy tunnel. Handshake takes 10 to 25 seconds; if your local ISP/network blocks the gateway, it switches to `Offline` and Smart Fallback keeps your scan working.
- **How to Use:** Opens the built-in User Guide, Tool Map, Methodology, and FAQ.
- **Settings (Gear Icon):** Optional free BscScan / Etherscan v2 API key input. Adding a key unlocks historical transaction analysis (exchange links, linked wallets graph, and probabilistic timezone window). Without a key, live on-chain balances and outbound nonce still work.
- **Navigation Tabs:** `01 Wallet Audit` -> `02 Connection Privacy` -> `03 Migration Planner`, plus `Advanced Lab` in the top bar for the experimental Sybil prototype.

---

## Tab 01: Wallet Audit (Where You Start)

Paste any BNB Chain address and click **Scan My Wallet** to query real-time blockchain state.

### Why a Scan Sometimes Takes ~10 Seconds
When Nym Mixnet is enabled, Unlinked tries to route the RPC query through Nym first. If the gateway does not respond within 10 seconds, **Smart Fallback** automatically completes the scan over normal internet (clearnet) so you are never stuck.

If Nym fails to connect, an amber banner appears:
- **Retry Nym:** Attempts the Nym Mixnet handshake again.
- **Scan on Clearnet Now:** Runs the scan immediately over clearnet without waiting.
- **Strict Bypass Guard (in Tab 03):** Off by default (Smart Fallback). If you turn it **ON**, Unlinked blocks clearnet fallback and stops with an error rather than leaking your IP.

### Status Badges After a Scan
- **Live BSC RPC:** Data was fetched live from BNB Chain RPC nodes.
- **BSC Mainnet (56) / BSC Testnet (97):** Which network was queried.
- **Mixnet Verified (All RPCs) / Partial Protection (Mixed Routes) / Clearnet RPC:** Whether all core RPC queries traveled through Nym, only some did, or the scan used direct clearnet. (If Clearnet is shown, the RPC node may have seen your IP for this read query, which does not risk your wallet funds.)
- **Coverage Label (`Live RPC State Only...`):** Tells you exactly what was checked. If any stablecoin check failed, it honestly displays `Partial: X/3 stablecoin checks failed`.

### The 4 Result Cards
1. **Exposure Score (`0-100`) & Risk Level:** Measures how visible and traceable this address is to an outside observer (`0-24 Low`, `25-49 Moderate`, `50-74 High`, `75+ Critical`). A higher score means more public activity, links, and traces, not necessarily more money.
2. **Visible Net Worth:** Public USD value of native BNB plus top stablecoins (`USDT`, `USDC`, `FDUSD`) on that address. Shows `Unavailable` if the live price feed is unreachable.
3. **Exchange (KYC) Links:** Shows known exchange hot-wallet transfer links (for example, `Binance Hot Wallet 7`) when an optional BscScan key is configured. It does not reveal personal identity, but shows a public trail to a centralized exchange.
4. **Probabilistic Activity Window:** Estimates likely quiet/sleep hours from historical transaction timestamps (requires optional BscScan key). Probabilistic heuristic only, not physical location.

### Bottom Sections
- **What a Stranger Can Learn:** Breaks down every factor that raised your score and its point contribution, plus an **Activity Status** chip (`Activity Threshold Met` if 15+ outbound nonce, otherwise `New / Unproven`).
- **Linked Wallets Cluster Graph:** Visualizes funding, gas sponsor, and exchange connections around the address (shows subtle `Key Needed` placeholders when no BscScan key is set).
- **Open Migration Planner:** Takes your scanned address into Tab 03 (`Migration Planner`).

*Note: The three `Scenario:` buttons (`Exposed Whale 87/100`, `Sybil Cluster 92/100`, `Unlinked Wallet 12/100`) are offline illustrative presets, not live scans of your wallet.*

---

## Tab 02: Connection Privacy (Network Privacy & Verifiable Evidence)

Every time a standard wallet checks a balance, the RPC node sees your home IP alongside your wallet address. This tab tests whether Nym Mixnet is shielding your traffic and produces a verifiable Privacy Audit Certificate.

- **Verify My Connection:** Runs **Echo IP -> 3-Flow Benchmark -> Bypass Suite** in sequence.
  - Summary Strip: **Green** when all checks pass and Nym verified everything; **Amber** when partial (for example, if Nym is offline on your network).
- **Export Audit Certificate (`.md` / `.json`) & Verify:** Downloads your timestamped report and lets anyone verify its canonical SHA-256 hash (`Verify Last JSON` or `Verify Uploaded .json`) to prove no ledger entry was altered.
- **Nym Mix-Fetch Tunnel & Strict Bypass Guard:** Toggle Mixnet routing (`Disable Mixnet Routing` / `Connect Nym Mixnet`) or switch between `Fallback Allowed (Smart Fallback)` and `Fail-Closed ON`.
- **Echo Service Source IP Comparison:** Queries the exact same service (`api.ipify.org`) over clearnet and Nym Mixnet. Marks **Verified** only when both legs succeed and show different IPs; otherwise honestly reports `Incomplete / Failed`.
- **3-Flow BNB RPC Latency Comparison:** Benchmarks `eth_blockNumber`, `eth_getBalance`, and `eth_getTransactionCount` over clearnet vs. Nym. If Nym is offline, the Mixnet column shows `-` and `Clearnet Fallback Only (Mixnet Offline)` (never mislabeled as Mixnet).
- **Automated 3-Step Bypass Verification Evidence:** Tests (1) live Mixnet request, (2) forced-offline + Strict Guard ON (must block and log `blocked-bypass`), and (3) forced-offline + Guard OFF (clearnet fallback).
- **Live Outbound Flow Ledger:** Real-time log of every request, its route (`mixnet`, `clearnet`, or `blocked`), latency, and status.
- **Empirical BNB Chain RPC Benchmark (`6/8 Reachable`):** Pre-measured reachability and Cloudflare edge status across 8 public BSC RPCs (`scripts/benchmark-rpcs.mjs`) explaining why Unlinked uses multi-RPC failover.
- **Anchor Audit Certificate on BSC Testnet (`AuditRegistry.sol`):** Optional advanced step. Deploy `UnlinkedAuditRegistry` to BSC Testnet (Chain ID 97) with MetaMask/Rabby and anchor your certificate's SHA-256 hash on-chain.

---

## Tab 03: Migration Planner (Planning Tool Only)

Helps you plan a migration from an exposed wallet to a fresh wallet without leaving obvious correlation links (identical amounts, immediate timing, or direct gas funding). This is a planning tool and never moves mainnet funds.

- **Source Wallet (From):** The wallet you scanned.
- **Fresh Destination Wallet (To):** Paste an empty wallet address or click **Generate Fresh Wallet** to create one locally in your browser (save the private key immediately if you plan to use it; it is shown once).
- **Amount, Exit Split Chunks, Minimum Withdrawal Delay:** Configure how much to move, how many uneven chunks to split into (3+ recommended), and the minimum delay between exits (15+ minutes required, 30+ recommended).
- **Fund gas from old wallet:** Keep this unchecked. Sending gas directly from your old wallet permanently links both addresses on-chain.
- **Anti-Leak Guard:** Evaluates your plan in real time. Green (`Migration Plan Checks Passed: No Configured Direct-Link Risks Detected`) generates randomized uneven chunks (for example, `Exit #1`, `Exit #2`, `Exit #3`). Red highlights any leak risk; **Auto-Fix All Leaks** applies safe defaults.
- **Generate AnomaPay Shielded Exit:** Uses `@anomaorg/anoma-app-sdk` locally to derive a cryptographic `PayAddress` and keyring preview. Automatic shielded relayer settlement is not part of this client demo.
- **Send Live BSC Testnet Tx (Exit #1):** Enabled only when the wallet owner connects and confirms on **BSC Testnet**. Sends only the first chunk in test tBNB and returns a BscScan Testnet tx link.
- **Re-Scan Fresh Wallet:** Sends your destination address back to Tab 01 to verify its clean starting score.

---

## Advanced Lab: Sybil Lab (Beta) (Experimental Local Prototype)

Demonstrates a local Semaphore v4 activity-credential prototype without linking back to an old wallet (does not verify human identity or unique personhood):
- **Generate Semaphore Identity Prototype:** Creates a local `@semaphore-protocol/core` v4 identity commitment, Merkle group root, and single-use nullifier hash.
- **Test Double-Claim (Should Reject):** Attempts a second claim with the same identity and rejects it (`NullifierAlreadyUsed`).
- *Scope note:* Local cryptographic prototype only; no on-chain Groth16 verifier contract is deployed in this version.

---

## Quick 6-Step Walkthrough

1. Open **Tab 01 (`Wallet Audit`)**, paste any BSC address, and click **Scan My Wallet** (or click **Scan on Clearnet Now** if Nym is slow on your network).
2. Review your **Privacy Exposure Level**, **Public Balance Visibility**, and **What a Stranger Can Learn** list.
3. *(Optional)* Add a free BscScan API key in **Settings** and re-scan to populate exchange links, activity window, and the cluster graph.
4. Open **Tab 02 (`Migration Planner`)**, configure your fresh destination wallet, split chunks, and delays until **Migration Plan Checks Passed** turns green. Real transfers are not executed automatically; the testnet button is demo-only.
5. Open **Tab 03 (`Connection Privacy`)** and click **Verify My Connection** to inspect your live Echo IP, 3-Flow latency, Bypass Suite, and export your SHA-256 Audit Certificate.
6. *(Optional)* Explore **Tab 04** to test single-use Semaphore nullifier protection.
