# MOU-Guru Legal Guide & Reference

## Complete MOU Lifecycle

### Flow: Draft → Pending Approval → Active → Expired/Terminated/Renewed

```
1. CREATE        → Status: "Draft"
   - Fill wizard (agreement type, parties, dates, terms)
   - System creates MOU + auto-links parties
   - AI analyzes for risks and obligations

2. EDIT          → Status: "Draft" (or "Pending Approval")
   - Rich text editor (MOUEditor.tsx)
   - AI-generated content via M-Guru
   - Clause flagging system
   - Version history tracking

3. INVITE        → Parties receive invite links
   - WhatsApp, SMS, Email, In-app, or Copy Link
   - Counterparty clicks link → creates account → joins MOU

4. SIGN          → Per-clause digital signatures
   - Each party signs binding clauses
   - Real-time SSE updates
   - Signature metadata captured

5. FINALIZE      → Status: "Active"
   - All binding clauses must be signed by all parties
   - SHA-256 audit hash generated
   - Hash anchored on Polygon blockchain
   - MOU is cryptographically sealed

6. POST-FINALIZE → Status lifecycle
   - "Expired" when end_date passes
   - "Terminated" if either party terminates
   - "Renewed" if renewed before expiry
```

---

## Sample MOU Structures

### 1. NDA (Non-Disclosure Agreement)

**When to use:** Sharing confidential information (student data, research, trade secrets)

**Required fields:**
- `agreement_type`: "Non-Disclosure Agreement"
- `confidentiality_duration`: "2 years" (or custom)
- `non_compete`: true/false
- `non_solicitation`: true/false
- `ip_terms`: Who owns IP created during collaboration
- `termination_clause`: How to exit

**Key clauses:**
1. Scope of Confidentiality (what data is protected)
2. Duration of confidentiality obligation
3. Non-compete (can't compete during + X years after)
4. Non-solicitation (can't poach staff/students)
5. IP ownership
6. Governing law (which country's laws apply)
7. Termination (notice period)

**Sample binding_metadata:**
```json
{
  "description": true,
  "governing_law": true,
  "ip_terms": true,
  "renewal_terms": true,
  "termination_clause": true
}
```

---

### 2. Partnership Agreement

**When to use:** Multiple entities forming a joint venture or collaboration

**Required fields:**
- `agreement_type`: "Partnership Agreement"
- `equity_split`: e.g. "40-30-30 between parties"
- `capital_contributions`: What each party puts in
- `governance_structure`: How decisions are made
- `profit_sharing`: How profits are divided
- `decision_making`: Voting rules

**Key clauses:**
1. Capital contributions (cash + in-kind)
2. Equity/ownership split
3. Governance structure (board/committee)
4. Decision-making rules (simple majority vs 2/3 vs unanimous)
5. Profit distribution
6. Non-compete during partnership
7. Exit mechanism (buyout, dissolution)

**Sample binding_metadata:**
```json
{
  "description": true,
  "governing_law": true,
  "ip_terms": true,
  "renewal_terms": true,
  "termination_clause": true,
  "equity_split": true,
  "capital_contributions": true,
  "governance_structure": true,
  "profit_sharing": true,
  "decision_making": true
}
```

---

### 3. Service Agreement / SLA

**When to use:** One party providing services to another with performance guarantees

**Required fields:**
- `agreement_type`: "Service Agreement"
- `sla_metrics`: Performance targets (uptime, response time, etc.)
- `payment_terms`: How much, how often, penalties for late payment
- `ip_terms`: Who owns deliverables

**Key clauses:**
1. Scope of services
2. SLA metrics and measurement
3. Payment terms and penalties
4. Performance reviews
5. IP ownership of deliverables
6. Data protection compliance
7. Termination for breach

**Sample binding_metadata:**
```json
{
  "description": true,
  "governing_law": true,
  "sla_metrics": true,
  "payment_terms": true,
  "ip_terms": true,
  "renewal_terms": true,
  "termination_clause": true
}
```

---

### 4. Joint Venture

**When to use:** Two+ parties collaborating on a specific project

**Required fields:**
- `agreement_type`: "Joint Venture"
- `equity_split`: Ownership percentage
- `capital_contributions`: What each party invests
- `governance_structure`: Joint board/committee
- `profit_sharing`: Revenue split

---

### 5. Supply Agreement

**When to use:** One party supplying goods to another

**Required fields:**
- `agreement_type`: "Supply Agreement"
- `delivery_terms`: Delivery schedule, logistics
- `quality_standards`: Acceptance criteria
- `volume_commitments`: Minimum/maximum order quantities
- `payment_terms`: Payment schedule

---

## Legal Terms Glossary

### Core Agreement Terms

| Term | Definition | Example |
|------|-----------|---------|
| **Memorandum of Understanding (MOU)** | A formal agreement between two or more parties outlining a common line of action. Not always legally binding but shows serious intent. | "KU and JKUAT enter into this MOU to facilitate student transfer." |
| **Party** | An individual or entity that is part of the agreement. | "Party A: Kenyatta University" |
| **Governing Law** | The jurisdiction whose laws will interpret and enforce the agreement. | "Laws of Kenya" |
| **Effective Date** | The date when the agreement comes into force. | "29th August 2026" |
| **Term** | The duration for which the agreement is valid. | "2 years from the effective date" |
| **Recitals** | Background information at the start of an agreement explaining why it exists. | "WHEREAS the parties wish to collaborate on..." |

### Confidentiality & IP Terms

| Term | Definition |
|------|-----------|
| **Confidential Information** | Any data, knowledge, or material that is not publicly available and is shared under the agreement. |
| **Non-Disclosure Agreement (NDA)** | A legal contract where parties agree not to disclose confidential information. |
| **Non-Compete Clause** | Prevents a party from engaging in competing activities for a specified period and area. |
| **Non-Solicitation Clause** | Prevents a party from poaching employees, clients, or students. |
| **Intellectual Property (IP)** | Creations of the mind — inventions, designs, code, research, content. |
| **IP Assignment** | Transfer of ownership of intellectual property from one party to another. |
| **Pre-Existing IP** | IP that a party owned before the agreement started. |
| **Joint IP** | IP created collaboratively during the agreement. |

### Financial Terms

| Term | Definition |
|------|-----------|
| **Capital Contribution** | Cash, assets, or resources a party puts into the partnership. |
| **Equity Split** | The percentage of ownership each party holds. |
| **Profit Sharing** | How net profits are divided among parties. |
| **Reinvestment Reserve** | Portion of profits set aside for business growth before distribution. |
| **Payment Terms** | When and how payments must be made (e.g., "net 30" = pay within 30 days). |
| **Late Payment Interest** | Penalty charged for overdue payments (e.g., 2% per month). |
| **SLA (Service Level Agreement)** | Documented performance targets (uptime, response time, etc.). |

### Governance Terms

| Term | Definition |
|------|-----------|
| **Steering Committee** | A governing body that oversees the partnership. |
| **Simple Majority** | More than half of votes (e.g., 3 of 5 members). |
| **Two-Thirds Majority** | At least 2/3 of votes (e.g., 4 of 6 members). |
| **Unanimous Consent** | All parties must agree. |
| **Reserved Matters** | Critical decisions requiring unanimous consent (e.g., changing equity split). |
| **Quorum** | Minimum number of members who must be present for a valid decision. |

### Termination Terms

| Term | Definition |
|------|-----------|
| **Termination for Convenience** | Either party can end the agreement with notice (no reason needed). |
| **Termination for Cause** | Ending the agreement due to breach, insolvency, or misconduct. |
| **Notice Period** | How much advance warning must be given before termination (e.g., 3 months). |
| **Cure Period** | Time given to fix a breach before termination is effective (e.g., 30 days). |
| **Force Majeure** | Unforeseeable events (war, pandemic, natural disaster) that excuse non-performance. |

### Dispute Resolution

| Term | Definition |
|------|-----------|
| **Arbitration** | Private dispute resolution outside court, binding on parties. |
| **Mediation** | Non-binding dispute resolution with a neutral third party. |
| **Jurisdiction** | The court or legal system that has authority over disputes. |
| **NCIA** | Nairobi Centre for International Arbitration — Kenya's arbitration body. |
| **Severability** | If one clause is invalid, the rest of the agreement remains enforceable. |

### Compliance & Risk

| Term | Definition |
|------|-----------|
| **Due Diligence** | Investigation of a party before entering an agreement. |
| **Anti-Corruption Clause** | Prohibits bribery and corrupt practices. |
| **Data Protection Act (Kenya)** | Law governing how personal data is collected, stored, and processed. |
| **Compliance** | Adhering to laws, regulations, and the agreement's terms. |
| **Material Breach** | A serious violation that goes to the heart of the agreement. |
| **Indemnification** | One party compensates the other for losses caused by their actions. |
| **Limitation of Liability** | Caps the amount one party can be sued for. |

### MOU-Guru Specific Terms

| Term | Definition |
|------|-----------|
| **Binding Metadata** | JSON object marking which clauses require signatures (e.g., `{"ip_terms": true}`). |
| **Signed State** | Record of which parties signed which clauses, with timestamps. |
| **PQC Hash** | Post-Quantum Cryptographic hash — a SHA-256 fingerprint of the finalized MOU. |
| **Blockchain Anchor** | Storing the MOU hash on Polygon blockchain for immutable verification. |
| **Clause Flag** | An AI-generated or user-created flag on a specific clause indicating a risk or concern. |
| **Audit Log** | Immutable record of all actions taken on an MOU. |
| **E-Stamp** | Electronic stamp duty required by Kenya's Stamp Duty Act for legal validity. |
| **Smart Variables** | Dynamic fields in templates that are filled per-party (e.g., party-specific obligations). |

---

## Kenya-Specific Legal Notes

### Stamp Duty Act
- Agreements in Kenya may require stamp duty payment to be legally enforceable
- Typical rates: 1% for agreements not exceeding KES 100,000; 2% for amounts above
- E-stamps can be purchased via the KRA eStamp portal

### Data Protection Act, 2019
- Requires consent before collecting personal data
- Data must be processed lawfully and fairly
- Cross-border data transfers require safeguards
- Applies to student data in educational MOUs

### Companies Act, 2015
- Partnerships must be registered if they carry on business
- Joint ventures may need separate legal entity status
- Directors have fiduciary duties

### Arbitration Act, 1995
- Kenya supports international arbitration
- NCIA is the primary arbitration body
- Arbitral awards are enforceable as court judgments

### Employment Act, 2007
- Non-compete clauses must be reasonable in scope and duration
- Non-solicitation must not unreasonably restrict livelihood
- Garden leave provisions may apply

---

## MOU Completion Checklist

### Before Creating
- [ ] Identify all parties (names, registration numbers)
- [ ] Determine agreement type (NDA, Partnership, Service, JV, Supply)
- [ ] Set start and end dates
- [ ] Define governing law (usually Laws of Kenya)
- [ ] Decide which clauses are binding

### During Creation
- [ ] Fill all required wizard fields
- [ ] Add at least 2 parties
- [ ] Set binding_metadata for clauses requiring signatures
- [ ] Review AI risk analysis
- [ ] Generate or upload content_html

### Before Finalization
- [ ] All parties have been invited and accepted
- [ ] All parties are verified (identity verification)
- [ ] All parties with approval_role "Approver" have approved
- [ ] All binding clauses are signed by all parties
- [ ] Payment completed (if required by tenant billing)
- [ ] E-stamp verified (if stamp_status is "required")

### Finalization
- [ ] Click "Create Draft & Continue to Execution"
- [ ] System generates SHA-256 hash
- [ ] Hash is anchored on Polygon blockchain
- [ ] MOU status changes to "Active"
- [ ] Download PDF with signatures and blockchain proof

### Post-Finalization
- [ ] Distribute signed copies to all parties
- [ ] Store blockchain TX hash for verification
- [ ] Set reminders for renewal/expiration dates
- [ ] Monitor compliance with agreement terms
