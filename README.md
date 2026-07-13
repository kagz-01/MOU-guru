# MOU-Guru

MOU-Guru is the absolute standard for enterprise organizations to establish,
enforce, and log Memoranda of Understanding with zero ambiguity. It brings
clarity, security, and intelligence to the MOU creation process.

## Key Features (Phase 2 Complete)

1. **Dynamic Clause Toggling / Enforceability Visualizer**: Visually
   distinguishes binding vs. non-binding clauses in the UI and enforces split
   signing where signatories explicitly approve binding terms.

2. **Post-Quantum Cryptography (PQC) Seals**: Generates a blockchain-like
   immutable signature chain sealed with quantum-resistant signatures (simulated
   ML-DSA format) to guarantee document integrity.

3. **AI Pre-signature Drafting (Gemini Integration + Local Fallback)**:
   Real-time risk analysis, risk-scoring, and playbook suggestions using the
   Gemini API. Detects "accidental enforceability" (e.g., using "shall" in a
   non-binding section). If Gemini is unavailable, falls back to a local
   rules-based engine.

## Getting Started

1. Clone the repository.
2. Ensure you have [Deno](https://deno.land/) installed.
3. Copy `.env.example` to `.env` and fill in the required values (e.g.,
   `GEMINI_API_KEY`, database settings or `MOCK_DB=true` for local dev).
4. Run the development server:
   ```bash
   deno task start
   ```

## Development & Testing

- **Formatting:** `deno fmt`
- **Linting:** `deno lint`
- **Type Checking:** `deno task check`

## Documentation

For a detailed breakdown of the features and technical implementation, see
[mou-guru-features.md](mou-guru-features.md).
