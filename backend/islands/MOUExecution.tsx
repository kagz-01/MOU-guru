// islands/MOUExecution.tsx
import { useState } from "preact/hooks";

type MOUExecutionParty = {
  party_id?: number | string;
  name?: string;
  role?: string;
};

export function buildExecutionPartyOptions(
  parties?: MOUExecutionParty[] | null,
) {
  const normalized = (parties ?? [])
    .filter((party) => party?.name?.trim())
    .map((party) => ({
      party_id: typeof party.party_id === "number"
        ? party.party_id
        : Number(party.party_id ?? 0),
      name: String(party.name).trim(),
      role: String(party.role || "Participant").trim(),
    }));

  if (normalized.length > 0) {
    return normalized;
  }

  return [{ party_id: 0, name: "Counterparty Representative", role: "Participant" }];
}

type PqcSeal = {
  algorithm: string;
  signature: string;
  public_key: string;
  sealed_at: string;
  previous_hash: string | null;
};

type AuditLog = {
  audit_id: number;
  table_name: string;
  record_id: number;
  action: string;
  changed_at: string | Date;
  changed_by: number | null;
  diff: { pqc_seal?: PqcSeal; [key: string]: unknown } | null;
  payload_hash?: string | null;
  previous_hash?: string | null;
};

type MOUExecutionProps = {
  mouId: string;
  _referenceNo: string;
  initialStatus: string;
  bindingMetadata: Record<string, boolean>;
  clauses: {
    description: string;
    governing_law: string;
    ip_terms: string;
    renewal_terms: string;
    termination_clause: string;
  };
  initialAuditLogs: AuditLog[];
  parties?: MOUExecutionParty[];
  initialSignedState?: {
    parties?: Array<{
      party_id: number | string;
      name: string;
      role: string;
      signer_name: string;
      signed_at: string;
      status: string;
      clause?: string;
    }>;
  };
};

export default function MOUExecution({
  mouId,
  _referenceNo,
  initialStatus,
  bindingMetadata,
  clauses,
  initialAuditLogs,
  parties = [],
  initialSignedState,
}: MOUExecutionProps) {
  const [status, setStatus] = useState(initialStatus);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialAuditLogs);
  const [signedClauses, setSignedClauses] = useState<Record<string, string>>(
    (initialSignedState?.parties ?? []).reduce((acc, party) => {
      if (party.clause) {
        acc[party.clause] = `${party.name} • ${party.signer_name}`;
      }
      return acc;
    }, {} as Record<string, string>),
  );
  const [signerName, setSignerName] = useState("");
  const [selectedPartyId, setSelectedPartyId] = useState<number | null>(
    buildExecutionPartyOptions(parties)[0]?.party_id || null,
  );
  const [signingField, setSigningField] = useState<string | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const [isSealing, setIsSealing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [signedParties, setSignedParties] = useState<
    Array<{
      party_id: number | string;
      signer_name: string;
      signed_at: string;
      role: string;
      name: string;
      status: string;
      clause?: string;
    }>
  >(initialSignedState?.parties ?? []);

  // Identify which clauses are binding and have text
  const bindingFields = Object.entries(bindingMetadata)
    .filter(([key, val]) =>
      val === true && clauses[key as keyof typeof clauses]
    )
    .map(([key]) => key);

  const partyOptions = buildExecutionPartyOptions(parties);
  const activeParty = partyOptions.find((party) => party.party_id === selectedPartyId)
    ?? partyOptions[0];
  const allSigned = bindingFields.every((field) => signedClauses[field]);

  const openSigningModal = (field: string) => {
    setSigningField(field);
    setSignerName("");
    setError(null);
  };

  const executeSignClause = async () => {
    if (!selectedPartyId) {
      setError("Please select a party before signing.");
      return;
    }
    if (!signerName.trim()) {
      setError("Please enter your name to authenticate signature.");
      return;
    }
    if (!signingField) {
      setError("No clause selected for signature.");
      return;
    }

    setIsSigning(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/mou/${mouId}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          party_id: selectedPartyId,
          signer_name: signerName.trim(),
          clause: signingField,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to record party signature");
      }

      const signoffLabel = `${activeParty?.name || "Counterparty Representative"} • ${signerName.trim()}`;
      setSignedClauses((prev) => ({
        ...prev,
        [signingField]: signoffLabel,
      }));
      setSignedParties((prev) => {
        const normalizedPartyId = selectedPartyId ?? 0;
        const updatedEntry = {
          party_id: normalizedPartyId,
          name: activeParty?.name || "Counterparty Representative",
          role: activeParty?.role || "Participant",
          signer_name: signerName.trim(),
          signed_at: new Date().toISOString(),
          status: "Signed",
          clause: signingField,
        };
        return [
          ...prev.filter((entry) => !(
            String(entry.party_id) === String(normalizedPartyId)
            && entry.clause === signingField
          )),
          updatedEntry,
        ];
      });
      setSigningField(null);
      setError(null);
      setSuccess("Party signature recorded successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record party signature");
    } finally {
      setIsSigning(false);
    }
  };

  const executeFinalSealing = async () => {
    setIsSealing(true);
    setError(null);
    setSuccess(null);
    try {
      const signatories = signedParties.map((entry) => ({
        party_id: entry.party_id,
        party: {
          party_id: entry.party_id,
          name: entry.name,
          role: entry.role,
        },
        signer_name: entry.signer_name,
        clause: entry.clause,
        signed_at: entry.signed_at,
      }));
      const response = await fetch(`/api/mou/${mouId}/finalize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signed_state: { signatories } }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Failed to finalize MOU");
      }

      const result = await response.json();
      setStatus(result.status);
      setSuccess(
        "Protocol cryptographically sealed using ML-DSA-65 signature chain!",
      );

      // Refresh audit logs
      if (result.audit_entry) {
        setAuditLogs((prev) => [result.audit_entry, ...prev]);
      }

      // Auto reload after 2s to reflect changes in layout
      setTimeout(() => {
        globalThis.location.reload();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate seal");
    } finally {
      setIsSealing(false);
    }
  };

  const getFieldLabel = (field: string) => {
    switch (field) {
      case "description":
        return "Strategic Overview & Intent";
      case "governing_law":
        return "Governing Law";
      case "ip_terms":
        return "IP Directives";
      case "renewal_terms":
        return "Renewal Matrix";
      case "termination_clause":
        return "Termination Clause";
      default:
        return field;
    }
  };

  return (
    <div class="space-y-10">
      {/* 1. Split Signing Interface */}
      {status !== "Active" && status !== "Expired" && (
        <section class="border-4 border-foreground bg-background p-8 shadow-[8px_8px_0px_0px_currentColor] space-y-6">
          <div class="border-b-2 border-foreground pb-4">
            <h3 class="text-3xl font-black font-serif uppercase tracking-tight">
              Split Sign-Off Console
            </h3>
            <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground mt-1">
              Verify and execute consent on individual binding clauses.
            </p>
          </div>

          {error && (
            <div class="p-4 bg-red-950/20 text-red-500 border border-red-500 text-xs font-bold uppercase tracking-widest">
              {error}
            </div>
          )}

          {success && (
            <div class="p-4 bg-emerald-950/20 text-emerald-500 border border-emerald-500 text-xs font-bold uppercase tracking-widest animate-pulse">
              {success}
            </div>
          )}

          <div class="p-4 border border-border/40 bg-black/20">
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Attached signatories
            </p>
            <div class="mt-3 flex flex-wrap gap-2">
              {partyOptions.map((party) => (
                <span
                  key={`${party.party_id}-${party.name}`}
                  class={`text-xs border px-3 py-1 ${selectedPartyId === party.party_id ? "border-foreground bg-foreground text-background" : "border-border/40 text-muted-foreground"}`}
                >
                  {party.name} · {party.role}
                </span>
              ))}
            </div>
          </div>

          {bindingFields.length === 0
            ? (
              <div class="p-6 border-2 border-dashed border-border text-center">
                <p class="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                  All sections are designated as Non-Binding. No separate
                  sign-offs required.
                </p>
              </div>
            )
            : (
              <div class="space-y-4">
                {bindingFields.map((field) => {
                  const isSigned = signedClauses[field];
                  return (
                    <div
                      key={field}
                      class={`p-6 border-2 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                        isSigned
                          ? "border-emerald-500 bg-emerald-500/5"
                          : "border-rose-500/30"
                      }`}
                    >
                      <div>
                        <span class="text-[10px] font-black uppercase tracking-widest text-rose-500 bg-rose-500/10 px-2 py-0.5 border border-rose-500/20 mb-2 inline-block">
                          Binding Clause
                        </span>
                        <h4 class="font-bold text-lg font-serif">
                          {getFieldLabel(field)}
                        </h4>
                        <p class="text-xs text-muted-foreground mt-1 font-mono max-w-xl truncate">
                          {clauses[field as keyof typeof clauses]}
                        </p>
                      </div>

                      <div>
                        {isSigned
                          ? (
                            <div class="flex items-center gap-3">
                              <span class="text-xs font-black uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-3 py-2 border border-emerald-500/20">
                                Signed by: {isSigned} ✅
                              </span>
                            </div>
                          )
                          : (
                            <button
                              type="button"
                              onClick={() => openSigningModal(field)}
                              class="btn text-xs px-6 py-3 border-rose-500 bg-rose-600 hover:bg-rose-700 text-white"
                            >
                              Execute Consent
                            </button>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          {/* Inline Signing Modal/Overlay */}
          {signingField && (
            <div class="p-6 border-4 border-foreground bg-background shadow-[6px_6px_0px_0px_currentColor] animate-slide-up space-y-4">
              <h4 class="font-black font-serif text-xl uppercase">
                Authorize Clause Signature // {getFieldLabel(signingField)}
              </h4>
              <p class="text-xs text-muted-foreground leading-relaxed">
                By entering your full name below, you cryptographically sign off
                on the specific terms contained within the{" "}
                <strong>{getFieldLabel(signingField)}</strong> section.
              </p>
              <div class="flex flex-col md:flex-row gap-4">
                <select
                  value={selectedPartyId ?? 0}
                  onChange={(e) => {
                    const target = e.currentTarget as HTMLSelectElement;
                    setSelectedPartyId(Number(target.value));
                  }}
                  class="px-4 py-3 border-2 border-border bg-background focus:border-foreground focus:outline-none transition-colors font-serif"
                >
                  {partyOptions.map((party) => (
                    <option value={party.party_id}>
                      {party.name} ({party.role})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Your Full Name"
                  value={signerName}
                  onInput={(e) =>
                    setSignerName((e.target as HTMLInputElement).value)}
                  class="flex-1 px-4 py-3 border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif"
                />
                <button
                  type="button"
                  onClick={executeSignClause}
                  class="btn text-xs px-6"
                  disabled={isSigning}
                >
                  {isSigning ? "Recording signature..." : "Verify Seal"}
                </button>
                <button
                  type="button"
                  onClick={() => setSigningField(null)}
                  class="btn-outline text-xs px-4"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Final Seal execution console */}
          <div class="pt-6 border-t-2 border-border flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p class="text-sm font-bold uppercase tracking-widest">
                Verification Checklist: {Object.keys(signedClauses).length} /
                {" "}
                {bindingFields.length} Signed
              </p>
              <p class="text-xs text-muted-foreground mt-1">
                {!allSigned
                  ? "Authorize all binding clauses above to enable cryptographic sealing."
                  : "All binding parameters verified. Ready for blockchain-like PQC signing."}
              </p>
            </div>

            <button
              type="button"
              onClick={executeFinalSealing}
              disabled={!allSigned || isSealing}
              class={`btn text-sm px-10 py-5 ${
                !allSigned || isSealing
                  ? "opacity-50 pointer-events-none"
                  : "bg-foreground text-background border-foreground shadow-[6px_6px_0px_0px_currentColor]"
              }`}
            >
              {isSealing
                ? "Generating Seal..."
                : "🔒 Cryptographic Finalization"}
            </button>
          </div>
        </section>
      )}

      {/* 2. Cryptographic Audit Log / Ledger Details */}
      <section class="border-4 border-foreground bg-background p-8 shadow-[8px_8px_0px_0px_currentColor] space-y-6">
        <div class="border-b-2 border-foreground pb-4">
          <h3 class="text-3xl font-black font-serif uppercase tracking-tight">
            Cryptographic Audit Ledger
          </h3>
          <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground mt-1">
            Tamper-proof history of agreement transactions verified via
            ML-DSA-65 signature chain.
          </p>
        </div>

        {auditLogs.length === 0
          ? (
            <p class="text-xs text-muted-foreground italic">
              Zero logs logged in this protocol ledger.
            </p>
          )
          : (
            <div class="space-y-6">
              {auditLogs.map((log) => {
                const pqcSeal = log.diff?.pqc_seal;
                const hasPqc = Boolean(pqcSeal);
                return (
                  <div
                    key={log.audit_id}
                    class={`p-6 border-2 border-foreground space-y-4 ${
                      log.action === "FINALIZE"
                        ? "bg-secondary/5 border-l-8 border-l-primary"
                        : "border-border opacity-70"
                    }`}
                  >
                    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                      <div class="flex items-center gap-3">
                        <span
                          class={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border ${
                            log.action === "FINALIZE"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {log.action}
                        </span>
                        <span class="text-xs font-mono font-bold text-muted-foreground">
                          TX //{" "}
                          {new Date(String(log.changed_at)).toLocaleString()}
                        </span>
                      </div>

                      {hasPqc && (
                        <span class="text-[9px] font-black uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/20">
                          VERIFIED: ML-DSA-65 SEALED
                        </span>
                      )}
                    </div>

                    {log.payload_hash && (
                      <div class="space-y-1">
                        <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                          Payload SHA-256 Hash
                        </span>
                        <div class="font-mono text-xs font-bold bg-muted p-3 border border-border break-all select-all">
                          {log.payload_hash}
                        </div>
                      </div>
                    )}

                    {hasPqc && (
                      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-xs font-mono">
                        <div class="space-y-2">
                          <div>
                            <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground block mb-1">
                              Signature Algorithm
                            </span>
                            <span class="font-bold">
                              {pqcSeal?.algorithm}
                            </span>
                          </div>
                          <div>
                            <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground block mb-1">
                              ML-DSA-65 Public Key (truncated)
                            </span>
                            <span class="text-muted-foreground break-all">
                              {pqcSeal?.public_key}
                            </span>
                          </div>
                        </div>

                        <div class="space-y-2">
                          <div>
                            <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground block mb-1">
                              Previous Hash Block
                            </span>
                            <span class="text-muted-foreground break-all">
                              {pqcSeal?.previous_hash ||
                                "0000000000000000000000000000000000000000000000000000000000000000"}
                            </span>
                          </div>
                          <div>
                            <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground block mb-1">
                              ML-DSA-65 Cryptographic Seal Signature
                            </span>
                            <span class="text-muted-foreground break-all">
                              {pqcSeal?.signature}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
      </section>
    </div>
  );
}
