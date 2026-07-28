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

## Deployment Instructions (Testnet)

1. Export a Metamask Private Key to `RELAYER_PRIVATE_KEY` in `.env`.
2. Fund the wallet with test POL from the
   [Polygon Faucet](https://faucet.polygon.technology/).
3. Run `deno run -A contracts/deploy.ts`.
4. Copy the deployed contract address to `MOU_REGISTRY_ADDRESS` in `.env`.

> [!NOTE]
> If these environment variables are absent, the application gracefully degrades
> to **Simulation Mode**, logging the anchoring events to the terminal instead
> of broadcasting them to Polygon.
