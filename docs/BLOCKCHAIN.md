# The Trust Layer: Blockchain & Proof of Existence

## Overview

MOU-Guru leverages the **Polygon Amoy Testnet** to provide an immutable,
cryptographically secure **Proof of Existence** for finalized institutional
agreements. By anchoring a SHA-256 hash of the complete MOU payload (including
all visual e-signatures) to a decentralized ledger, all parties can
independently verify that the document hasn't been tampered with since the exact
moment it was sealed.

## Architecture

```mermaid
graph TD
    A[MOU-Guru Backend] -->|Payload Hashing| B(sha256Hash)
    B -->|ethers.js| C{Polygon RPC}
    C -->|anchorMOU| D[MouRegistry Smart Contract]
    D -->|MOUAnchored Event| E[Polygon Ledger]
```

### 1. Payload Hashing (The Cryptographic Anchor)

When a Tenant Admin finalizes an MOU, the `/api/mou/[id]/finalize.ts` endpoint
aggregates the core document parameters alongside the `signatures` array.

Crucially, this `signatures` array contains the Base64 representations of the
signatures captured from the UI (Draw or Type pad). These are included in the
payload _before_ hashing.

```typescript
const payloadHash = await createImmutableAuditHash(
  "mous",
  String(user.user_id),
  { ...payload, signatures: signedPartyList },
  "mou",
  mou.mou_id,
);
```

This guarantees that the specific image data or typed text that was used to sign
the clause is cryptographically bound to the resulting `pqc_hash`.

**Hash algorithm:** The system uses **SHA-256** to produce the hex-encoded hash
that is anchored on-chain. The `sha256Hash` parameter passed to
`submitMouHashToBlockchain()` is always a 64-character lowercase hex string.

### 2. Blockchain Relayer

To ensure zero-friction onboarding, B2B clients do not need cryptocurrency
wallets. MOU-Guru operates a central Relayer Wallet (`RELAYER_PRIVATE_KEY`) that
pays gas fees (POL) on behalf of the users when anchoring. The
`backend/services/blockchain.ts` service orchestrates this via `ethers.js`.

### 3. Smart Contract Registry

The `contracts/MouRegistry.sol` acts as the decentralized anchor point. It
exposes a restricted `anchorMOU` function ensuring only the authoritative
MOU-Guru relayer can commit hashes, preventing unauthorized pollution.

## Verification API (`/verify-chain`)

MOU-Guru exposes a verification endpoint that queries the Polygon node in
real-time.

When a user clicks **"Verify Cryptographic Integrity"** in the MOU Execution
audit log:

1. The frontend hits `/api/mou/[id]/verify-chain`.
2. The endpoint reads the local `pqc_hash`.
3. It fetches the anchored hash from the `MouRegistry` smart contract on
   Polygon.
4. If they match, a success message verifies the cryptographic integrity. If
   they differ, the document is flagged as compromised.

## Simulation Mode

When the required environment variables (`RELAYER_PRIVATE_KEY` and
`MOU_REGISTRY_ADDRESS`) are missing or set to placeholder values, the blockchain
service automatically enters **Simulation Mode**. No cryptocurrency wallet or
RPC connection is required.

In Simulation Mode:

- The `submitMouHashToBlockchain()` function logs the MOU ID and truncated hash
  to the terminal.
- A 1.5-second artificial delay simulates network latency.
- A random 64-character hex string is returned as the mock transaction hash.
- The application continues to function normally — all finalize, draft, and
  verification flows remain operational.

This allows full local development without POL tokens or a Polygon RPC endpoint.
To activate live anchoring, follow the
[Deployment Instructions](#deployment-instructions-testnet) below.

## Fallback Behavior (Anchoring Failures)

When operating in live mode, the blockchain service handles failures gracefully:

- **Duplicate anchor (`MOU already anchored`):** If the smart contract rejects
  the transaction because the MOU was previously anchored, the service returns
  the sentinel string `ALREADY_ANCHORED:{mouId}` instead of throwing. The
  finalize flow continues normally and the existing on-chain proof is preserved.
- **Other transaction errors:** The error message is thrown and propagated to
  the caller. The finalize endpoint catches this and surfaces it as a
  user-facing error, allowing the admin to retry. The MOU remains in a
  `Finalized` state locally — the missing on-chain hash does not block document
  access or signature verification.
- **Read-only verification failure:** `verifyMouOnChain()` returns an empty
  string if the contract is unreachable or the MOU has no stored hash. The
  frontend displays an appropriate "not anchored" state rather than an error
  toast.

## Deployment Instructions (Testnet)

1. Export a Metamask Private Key to `RELAYER_PRIVATE_KEY` in `.env`.
2. Fund the wallet with test POL from the
   [Polygon Faucet](https://faucet.polygon.technology/).
3. Run `deno run -A contracts/deploy.ts`.
4. Copy the deployed contract address to `MOU_REGISTRY_ADDRESS` in `.env`.
