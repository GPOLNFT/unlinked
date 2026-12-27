# AGENTS.md

Repository contract for contributors and coding agents working on **Unlinked**.

## Setup & Commands

```bash
npm install
npm test
npm run lint
npm run build
npm run evidence
```

- `npm test`: Runs all unit and invariant tests offline via Node `--experimental-strip-types --test tests/*.test.mjs` (zero paid API keys required).
- `npm run evidence`: Re-probes the 8 public BNB Chain RPC endpoints (`scripts/benchmark-rpcs.mjs`) and runs the full test suite.
- `npm run lint` and `npm run build`: Must pass with zero errors before any commit or push.

## Core Invariants & Rules

1. **Zero Secret Leaks:** Never commit private keys, mnemonics, `.env` files, or personal API keys. Optional BscScan keys are entered client-side only in Settings.
2. **Honest Routing & Fallback:** Never label a clearnet fallback as `mixnet`. `isCertificateComplete` requires both same-service Echo verification (`clearIp !== mixnetIp`) and `mixnetVerified` across all 3 RPC benchmark flows.
3. **Canonical Certificate Integrity:** `buildPrivacyAuditCertificate` and `verifyPrivacyAuditCertificate` must hash the full canonical payload including all `entries`.
4. **No Em-Dashes / AI Copy Tics:** Keep docs and UI text in plain, natural builder language without em-dashes, en-dashes, or decorative dots.
