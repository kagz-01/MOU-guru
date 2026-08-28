# MOU-Guru Defense — Anticipated Questions & Answers

*Keep this open on your phone or printed beside you. Each answer is written the way you'd actually say it out loud — short first, technical detail second.*

---

## 1. The Title, Word by Word

**Q: What does "AI-Augmented, Blockchain-Verifiable Platform for MOU Lifecycle Management in Kenyan Institutions" actually mean?**

> "It's a system that uses AI to help draft MOUs grounded in real Kenyan law, uses blockchain so anyone can independently verify a signed document hasn't been tampered with, and manages the entire agreement lifecycle — not just the signature — for the Kenyan institutional context specifically."

Break it down if asked to elaborate:
- **AI-Augmented** — AI assists the human (suggests clauses, flags risk); a human always approves before anything is sent. Not autonomous.
- **Blockchain-Verifiable** — a hash of the signed document is anchored on-chain so a third party can check it hasn't changed, without trusting either signing institution.
- **Platform** — one multi-tenant web application; many institutions use it with data kept isolated from each other.
- **Lifecycle Management** — covers drafting → negotiation → signature → post-signature obligation tracking, not just e-signing.
- **Kenyan Institutions** — AI is grounded in Kenyan statute, billing runs on M-Pesa, identity verification uses KRA PIN — not a generic global tool.

---

## 2. Blockchain

**Q: What is blockchain, in simple terms?**

> "A blockchain is a public, shared record that many independent computers keep a copy of. Once something is written to it, changing it would require rewriting every copy at once — which is practically impossible. That makes it useful as a tamper-evident record."

**Q: Why does an MOU need blockchain? Isn't that overkill?**

> "A signed Word document or PDF can be edited and re-saved with no trace. I'm not using blockchain to store the MOU itself — I'm using it to store a fingerprint (a hash) of the final signed document. If there's ever a dispute about what was actually agreed, anyone can recompute that fingerprint and check it against the blockchain record, without having to trust either institution's copy."

**Q: Couldn't you get the same result with a normal timestamping service?**

> "Yes, technically — a centralized timestamp authority could do this too. The difference is trust: a centralized service means you're trusting that one authority is never compromised or coerced into backdating something. A public blockchain removes that single point of trust — verification doesn't depend on any one party staying honest."

**Q: Why Polygon specifically?**

> "Low transaction cost and full compatibility with standard Ethereum tooling. Institutions never need to hold cryptocurrency themselves — anchoring goes through one relayer wallet I control, so the complexity is hidden from the end user."

**Q: Is this on the real blockchain or a test one?**

> "Testnet — Polygon Amoy. That's a deliberate, disclosed limitation, not something I'm hiding. Migrating to mainnet just requires a funded, monitored relayer wallet and a plan for absorbing gas costs — that's in my recommendations for future work, not a technical blocker."

**Q: What exactly gets hashed?**

> "The finalised payload: the document content, the signatures, and the identity verification records, combined and hashed with SHA-256 before anchoring."

---

## 3. AI

**Q: Is this actually AI, or just calling ChatGPT/Gemini?**

> "It's Google's Gemini API — I didn't train a custom model, and I want to be upfront about that. The contribution isn't the model itself, it's how I ground it. Ungrounded LLMs fabricate legal citations at a dangerous rate — that's documented in the literature I reviewed. My system retrieves the actual relevant Kenyan statute text before the model drafts anything, and requires it to cite the specific provision it used."

**Q: What is RAG / retrieval-augmented generation, in plain terms?**

> "Instead of asking the AI to draft a clause from memory — which risks it inventing a law that doesn't exist — I first search a database of real Kenyan statutes for the most relevant sections, and I paste those directly into the AI's prompt. The AI is drafting with the actual law in front of it, not guessing."

**Q: How do you know the AI isn't hallucinating law?**

> "I manually verified every statutory citation the risk-assessment agent produced against the seeded statute database during evaluation — none were fabricated. I'll be honest that this was checked against a defined test set, not an exhaustive one, which is a limitation I've disclosed."

**Q: What happens if Gemini is down or you run out of API quota?**

> "Graceful degradation — the system falls back from Gemini to a local Ollama model, and if that's also unavailable, to a rule-based template. The platform doesn't just crash; it degrades in a controlled way."

**Q: What are the five agents you mention?**

> "Risk Assessor, Drafter, Obligation Miner, Strategic Advisor, and Credibility Assessor — each restricted to a specific task and specific database tools, coordinated by an orchestrator. If one agent fails, the orchestrator isolates that failure so it doesn't stop the whole cycle."

**Q: Does the AI ever act on its own, sending things to other parties?**

> "No. No AI-drafted output is transmitted to an external party without explicit human approval. That's a deliberate design boundary, not just a limitation."

---

## 4. Multi-Tenancy & Security

**Q: What does "multi-tenant" mean and why does it matter here?**

> "Multiple institutions — tenants — share the same platform, but their data must never mix. If University A and NGO B both use MOU-Guru, neither should ever be able to see the other's agreements."

**Q: How do you actually guarantee that isolation?**

> "Three independent layers: TypeScript enforces the tenant ID at compile time so a query can't even be written without it; JWT-based middleware derives the tenant ID from the authenticated session, never from anything the client sends; and the database itself enforces row-level security as a last backstop. All three would have to fail at once for a leak to happen."

**Q: Did you actually test that, or is it just theoretical?**

> "I ran adversarial penetration-style tests — trying to access another tenant's MOU by URL, forging a JWT with a different tenant ID, SQL injection on the search endpoint, accessing another tenant's user list. All were correctly blocked."

**Q: [If pushed] Did you find any actual security issues during the project?**

> "Yes, and I want to be upfront about it rather than claim a perfect record. A follow-up audit found three lower-traffic routes still resolving the tenant ID from an environment variable instead of the session — the same mistake I'd already fixed elsewhere, just not applied consistently. I corrected and re-verified all three. I think that's actually a stronger answer than claiming nothing was ever wrong — it shows the audit process works, and it's why I recommend centralising tenant resolution into one enforced helper function going forward."

**Q: What roles exist in the system?**

> "Six: superadmin and admin have full tenant control; editor can draft and edit; signatory can sign what they're assigned; viewer is read-only; and guest_collaborator is scoped to a single invited MOU only."

---

## 5. Scope, Objectives & Methodology

**Q: What were your four specific objectives?**

> "Develop a multi-tenant architecture with strict data isolation; integrate an AI drafting engine grounded in Kenyan statute; facilitate a dual-mode e-signature workflow with blockchain sealing; and streamline post-signature compliance through an autonomous obligation-monitoring engine."

**Q: How did you evaluate whether you met them?**

> "Each objective maps to specific evidence: the isolation objective to penetration testing results, the AI objective to the RAG pipeline and citation verification, the signature objective to the finalize/verify-chain code path, and the obligation objective to the 5-agent engine and reminder dispatch logs. All four are marked achieved with named evidence, not just self-reported."

**Q: Why MOUs specifically, not contracts generally?**

> "MOUs are treated as less formal than binding contracts, so institutions manage them with the weakest tooling — Word docs, spreadsheets, filing cabinets — even though the volume and stakes are high. That gap is bigger and more addressable than the contract-management space, which already has mature global players."

---

## 6. Limitations — Answer These Honestly, Don't Get Defensive

**Q: What are the biggest weaknesses of this system as it stands?**

> "Four, and I'll list them straight: blockchain anchoring is on testnet, not mainnet; the legal knowledge base covers a defined set of Kenyan statutes, not an exhaustive one; identity verification is limited to SMS OTP and KRA PIN, not full biometric KYC; and evaluation used synthetic and pilot data rather than long-term real-world deployment."

**Q: Why didn't you fix [limitation X] before defending?**

> "Time and scope. Each of these is a deliberate, disclosed boundary of this project's scope rather than an oversight — and each has a specific recommendation attached to it for future work, which shows I've thought through what closing that gap would actually require."

---

## 7. If You Get a Question You Don't Know

> "That's a fair question — I don't want to guess. Based on how I designed [related component], my best answer would be [reasoned guess], but I'd want to verify that against the actual code before committing to it."

This is a stronger answer than bluffing. Panels respect calibrated uncertainty far more than confident wrong answers.
