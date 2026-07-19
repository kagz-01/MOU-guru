# MOU-Guru: Blockchain DID & Proof of Existence

## Overview

MOU-Guru leverages the Polygon Amoy Testnet (and eventually Polygon Mainnet) to
provide an immutable, cryptographically secure **Proof of Existence** for
finalized institutional agreements. By anchoring a SHA-256 hash of the MOU
payload to a decentralized ledger, all parties can independently verify that the
document hasn't been tampered with since the moment it was signed.

## Architecture

```mermaid
graph TD
    A[MOU-Guru Backend] -->|Hash Generated| B(sha256Hash)
    B -->|ethers.js| C{Polygon RPC}
    C -->|anchorMOU| D[MouRegistry Smart Contract]
    D -->|MOUAnchored Event| E[Polygon Ledger]
```

### Components

1. **`contracts/MouRegistry.sol`**
   - A Solidity smart contract that acts as a decentralized registry.
   - Only the designated "Owner" (the MOU-Guru Relayer Wallet) can write to it,
     ensuring that malicious actors cannot pollute the registry.
   - Emits an `MOUAnchored` event which serves as public proof.

2. **Relayer Wallet (`RELAYER_PRIVATE_KEY`)**
   - The application holds a private key responsible for paying gas fees (POL).
   - Institutions do not need crypto wallets; MOU-Guru abstracts the web3
     complexity away.

3. **`backend/services/blockchain.ts`**
   - The TypeScript service using `ethers` to interact with the blockchain.
   - Automatically degrades to **Simulation Mode** in local development if a
     valid wallet/contract is not configured in `.env`.

## Verification Flow

When a user clicks "Verify" on an MOU:

1. The backend reads the MOU's stored post-quantum audit hash (`pqc_hash`) from
   the local database.
2. The `verifyMouOnChain` function queries the `MouRegistry` on Polygon.
3. If the stored on-chain hash matches the platform's stored `pqc_hash`, the MOU
   is cryptographically verified as intact and the local audit seal is
   consistent with the blockchain anchor.
4. If the chain hash exists but does not match the stored `pqc_hash`, the system
   flags a mismatch and surfaces it for investigation.

## Deployment Instructions (Testnet)

1. Export a Metamask Private Key to `RELAYER_PRIVATE_KEY` in `.env`.
2. Fund the wallet with test POL from the
   [Polygon Faucet](https://faucet.polygon.technology/).
3. Run `deno run -A contracts/deploy.ts`.
4. Copy the deployed contract address to `MOU_REGISTRY_ADDRESS` in `.env`.
