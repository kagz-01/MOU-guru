// islands/MOUExecution.tsx
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import NegotiationCanvas from "./NegotiationCanvas.tsx";
import AmendmentModal from "./AmendmentModal.tsx";
import ReportBreachModal from "./ReportBreachModal.tsx";
import RemindersManager from "./RemindersManager.tsx";

import MOUEditor from "./MOUEditor.tsx";
import MOUDownloader from "./MOUDownloader.tsx";
import InviteModal from "./InviteModal.tsx";

type MOUExecutionParty = {
  party_id?: number | string;
  name?: string;
  role?: string;
  verification_status?: string;
  verification_updated_at?: string;
  approval_role?: string;
  approval_status?: string;
  signed_at?: string;
  invite_status?: string;
};

export function buildExecutionPartyOptions(
  parties?: MOUExecutionParty[] | null,
) {
  const normalized = (parties ?? [])
    .filter((party) => party?.name?.trim())
    .map((party) => ({
      party_id: String(party.party_id ?? ""),
      name: String(party.name).trim(),
      role: String(party.role || "Participant").trim(),
    }));

  if (normalized.length > 0) {
    return normalized;
  }

  return [{
    party_id: "0",
    name: "Counterparty Representative",
    role: "Participant",
  }];
}

type PqcSeal = {
  algorithm: string;
  signature: string;
  public_key: string;
  sealed_at: string;
  previous_hash: string | null;
};

type AuditLog = {
  audit_id: string;
  mou_id: string | null;
  user_id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: Date;
  payload_hash?: string | null;
  previous_hash?: string | null;
};

type MOUExecutionProps = {
  mouId: string;
  title: string;
  _referenceNo: string;
  initialStatus: string;
  endDate?: string;
  bindingMetadata: Record<string, unknown>;
  clauses: {
    description: string;
    governing_law: string;
    ip_terms: string;
    renewal_terms: string;
    termination_clause: string;
  };
  initialAuditLogs: AuditLog[];
  parties?: MOUExecutionParty[];
  currentUserPartyId?: number | string;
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
  latestPayment?: {
    payment_id: string;
    status: string;
    amount: number;
    created_at: string | Date;
    mpesa_receipt_number?: string | null;
  } | null;
  paymentStatus?: {
    isPaid: boolean;
    requiresPayment: boolean;
    payment?: unknown;
  };
  blockchainTxHash?: string | null;
  contentHtml?: string;
};

type MOUExecutionPayment = MOUExecutionProps["latestPayment"];

function initialStateLatestPayment(latestPayment?: MOUExecutionPayment) {
  return latestPayment ?? null;
}

function initialStatePaymentStatus(
  paymentStatus?: MOUExecutionProps["paymentStatus"],
) {
  return paymentStatus ?? { isPaid: true, requiresPayment: false };
}

export default function MOUExecution({
  mouId,
  title: mouTitle,
  _referenceNo,
  initialStatus,
  endDate,
  bindingMetadata,
  clauses,
  initialAuditLogs,
  parties = [],
  currentUserPartyId,
  initialSignedState,
  latestPayment: initialLatestPayment,
  paymentStatus: initialPaymentStatus,
  blockchainTxHash,
  contentHtml,
}: MOUExecutionProps) {
  const [status, setStatus] = useState(initialStatus);
  const [_latestPayment, _setLatestPayment] = useState(
    initialStateLatestPayment(initialLatestPayment),
  );
  const [paymentStatus, setPaymentStatus] = useState(
    initialStatePaymentStatus(initialPaymentStatus),
  );
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialAuditLogs);
  const [txHash, setTxHash] = useState<string | null>(blockchainTxHash ?? null);
  const [pqcHash, setPqcHash] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const [timeLeft, setTimeLeft] = useState<
    { days: number; hours: number; mins: number } | null
  >(null);
  const [showEditor, setShowEditor] = useState(false);

  // Invite Welcome Overlay State
  const [welcomeData, setWelcomeData] = useState<
    {
      mou_title: string;
      inviting_org: string;
      role: string;
      party_name: string;
    } | null
  >(null);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(globalThis.location.href);
    const token = url.searchParams.get("invite_token");
    if (token) {
      fetch(`/api/mou/${mouId}/accept-invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite_token: token }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.mou_title) {
            setWelcomeData(data);
            setShowWelcome(true);
          }
          // Clean up the URL
          url.searchParams.delete("invite_token");
          globalThis.history.replaceState({}, "", url.toString());
        })
        .catch(console.error);
    }

    // Auto-open invite modal when coming from wizard with ?action=invite
    const action = url.searchParams.get("action");
    if (action === "invite") {
      setInviteModalOpen(true);
      url.searchParams.delete("action");
      globalThis.history.replaceState({}, "", url.toString());
    }
  }, [mouId]);

  useEffect(() => {
    if (
      !endDate || status === "Active" || status === "Expired" ||
      status === "Terminated"
    ) return;

    const calculateTimeLeft = () => {
      const targetDate = new Date(endDate);
      const now = new Date();
      const difference = targetDate.getTime() - now.getTime();

      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, mins: 0 });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((difference / 1000 / 60) % 60);

      setTimeLeft({ days, hours, mins });
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 60000); // Update every minute
    return () => clearInterval(timer);
  }, [endDate, status]);

  useEffect(() => {
    const sse = new EventSource(`/api/mou/${mouId}/sign_sse`);
    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "signature" && data.party_id && data.clause) {
          setSignedParties((prev) => {
            const exists = prev.find((p) =>
              String(p.party_id) === String(data.party_id) &&
              p.clause === data.clause
            );
            if (exists) return prev;
            return [...prev, {
              party_id: data.party_id,
              name: data.party_name || "Counterparty Representative",
              role: "Participant",
              signer_name: data.party_name || "Counterparty",
              signed_at: data.signed_at || new Date().toISOString(),
              status: "Signed",
              clause: data.clause,
            }];
          });
        } else if (data.type === "chat_message") {
          setLastChatEvent(data);
          // Optional: Add unread indicator logic here if drawer is closed
        }
      } catch (_e) {
        // ignore
      }
    };
    return () => sse.close();
  }, [mouId]);

  const [signerName, setSignerName] = useState("");
  const partyOptions = buildExecutionPartyOptions(parties);
  const hasBoundParty = currentUserPartyId !== undefined &&
    currentUserPartyId !== null;
  const [selectedPartyId, setSelectedPartyId] = useState<string>(
    partyOptions.find((party) =>
      String(party.party_id) === String(currentUserPartyId)
    )?.party_id ??
      partyOptions[0]?.party_id ??
      "0",
  );
  const [signingField, setSigningField] = useState<string | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [signatureMethod, setSignatureMethod] = useState<
    "draw" | "type" | "upload"
  >(
    "draw",
  );
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [providedVariables, setProvidedVariables] = useState<
    Record<string, string>
  >({});
  const [isSealing, setIsSealing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<
    { message: string; is_hash_matched: boolean } | null
  >(null);
  const [isVerifyingChain, setIsVerifyingChain] = useState(false);
  const [pendingFinalizeParties, setPendingFinalizeParties] = useState<
    Array<{
      party_id: number | string;
      name: string;
      role: string;
      missing_clauses?: string[];
    }>
  >([]);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [verificationPartyId, setVerificationPartyId] = useState<
    number | string | null
  >(null);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [verificationOtp, setVerificationOtp] = useState("");
  const [verificationMessage, setVerificationMessage] = useState<string | null>(
    null,
  );
  const [partyVerificationStatuses, setPartyVerificationStatuses] = useState<
    Record<string, string>
  >(
    Object.fromEntries(
      parties.map((
        party,
      ) => [
        String(party.party_id),
        String(
          (party as unknown as { verification_status?: string })
            .verification_status || "unverified",
        ),
      ]),
    ),
  );
  const [partyApprovalStatuses, setPartyApprovalStatuses] = useState<
    Record<string, { approval_role: string; approval_status: string }>
  >(
    Object.fromEntries(
      parties.map((
        party,
      ) => [
        String(party.party_id),
        {
          approval_role: String(
            (party as unknown as { approval_role?: string })
              .approval_role || "Participant",
          ),
          approval_status: String(
            (party as unknown as { approval_status?: string })
              .approval_status || "Pending",
          ),
        },
      ]),
    ),
  );
  const [partyInviteStatuses, setPartyInviteStatuses] = useState<
    Record<string, string>
  >(
    Object.fromEntries(
      parties.map((
        party,
      ) => [
        String(party.party_id),
        String(
          (party as unknown as { invite_status?: string })
            .invite_status || "pending",
        ),
      ]),
    ),
  );
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [addPartyModalOpen, setAddPartyModalOpen] = useState(false);
  const [addPartyName, setAddPartyName] = useState("");
  const [addPartyRole, setAddPartyRole] = useState("Participant");
  const [addPartyApprovalRole, setAddPartyApprovalRole] = useState(
    "Participant",
  );
  const [addPartyReason, setAddPartyReason] = useState("");
  const [addPartyLoading, setAddPartyLoading] = useState(false);
  const [addPartyError, setAddPartyError] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentPhoneNumber, setPaymentPhoneNumber] = useState("");
  const [paymentAmount, setPaymentAmount] = useState(100); // 100 KES = 1 Token
  const [paymentType, setPaymentType] = useState<
    "pay_per_document" | "premium_feature"
  >("pay_per_document");
  const [paymentPartyId, setPaymentPartyId] = useState<string>("0");
  const [paymentStatusText, setPaymentStatusText] = useState<string | null>(
    null,
  );
  const [isSendingPayment, setIsSendingPayment] = useState(false);
  const [_paymentCheckoutId, setPaymentCheckoutId] = useState<string | null>(
    null,
  );

  // Chat Drawer State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatUnread, setChatUnread] = useState(0);
  const [lastChatEvent, setLastChatEvent] = useState<
    Record<string, unknown> | null
  >(null);

  // Post-Signature Modals
  const [isAmendmentModalOpen, setIsAmendmentModalOpen] = useState(false);
  const [isBreachModalOpen, setIsBreachModalOpen] = useState(false);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);

  // Lifecycle Action State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTerminateModal, setShowTerminateModal] = useState(false);
  const [terminateReason, setTerminateReason] = useState("");
  const [isTerminating, setIsTerminating] = useState(false);
  const [showStampModal, setShowStampModal] = useState(false);
  const [stampRef, setStampRef] = useState("");
  const [stampKraRef, setStampKraRef] = useState("");
  const [stampDuty, setStampDuty] = useState("");
  const [isStamping, setIsStamping] = useState(false);

  // Lifecycle Actions
  const submitForApproval = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/mou/${mouId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_status: "Pending Approval" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit");
      setStatus("Pending Approval");
      setSuccess("MOU submitted for approval");
      setTimeout(() => setSuccess(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  const terminateMOU = async () => {
    if (!terminateReason.trim()) {
      setError("Termination reason is required");
      return;
    }
    setIsTerminating(true);
    setError(null);
    try {
      const res = await fetch(`/api/mou/${mouId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_status: "Terminated",
          reason: terminateReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to terminate");
      setStatus("Terminated");
      setShowTerminateModal(false);
      setTerminateReason("");
      setSuccess("MOU terminated");
      setTimeout(() => setSuccess(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsTerminating(false);
    }
  };

  const registerStamp = async () => {
    if (!stampRef.trim()) {
      setError("Stamp reference is required");
      return;
    }
    setIsStamping(true);
    setError(null);
    try {
      const res = await fetch(`/api/mou/${mouId}/stamp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stamp_reference: stampRef,
          kra_reference: stampKraRef || undefined,
          kra_duty_amount: stampDuty ? Number(stampDuty) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to register stamp");
      setShowStampModal(false);
      setStampRef("");
      setStampKraRef("");
      setStampDuty("");
      setSuccess("E-Stamp registered successfully");
      setTimeout(() => globalThis.location.reload(), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsStamping(false);
    }
  };

  const approveParty = async (partyId: string, approved: boolean) => {
    try {
      const res = await fetch(`/api/mou/${mouId}/approve-party`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          party_id: partyId,
          approval_status: approved ? "Approved" : "Rejected",
        }),
      });
      if (res.ok) {
        setPartyApprovalStatuses((prev) => ({
          ...prev,
          [partyId]: {
            ...prev[partyId],
            approval_status: approved ? "Approved" : "Rejected",
          },
        }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  // --- Offline / Network Detection ---
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false,
  );
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    globalThis.addEventListener("online", goOnline);
    globalThis.addEventListener("offline", goOffline);
    return () => {
      globalThis.removeEventListener("online", goOnline);
      globalThis.removeEventListener("offline", goOffline);
    };
  }, []);
  const [signedParties, setSignedParties] = useState<
    Array<{
      party_id: number | string;
      signer_name: string;
      signed_at: string;
      role: string;
      name: string;
      status: string;
      clause?: string;
      signature_metadata?: Record<string, unknown> | null;
    }>
  >(initialSignedState?.parties ?? []);

  // Identify which clauses are binding and have text
  const bindingFields = Object.entries(bindingMetadata)
    .filter(([key, val]) =>
      val === true && clauses[key as keyof typeof clauses]
    )
    .map(([key]) => key);

  const totalBindingClauses = bindingFields.length;

  const partySignatureSummary = useMemo(() => {
    const summary = new Map<string, {
      party: MOUExecutionParty;
      signedClauses: number;
      completionPercent: number;
      latestStatus: string;
      signedAt: string | null;
    }>();

    for (const party of partyOptions) {
      summary.set(String(party.party_id), {
        party,
        signedClauses: 0,
        completionPercent: totalBindingClauses > 0 ? 0 : 100,
        latestStatus: totalBindingClauses > 0 ? "Pending" : "Signed",
        signedAt: null,
      });
    }

    for (const entry of signedParties) {
      const key = String(entry.party_id);
      const existing = summary.get(key) ?? {
        party: { party_id: entry.party_id, name: entry.name, role: entry.role },
        signedClauses: 0,
        completionPercent: 0,
        latestStatus: "Pending",
        signedAt: null,
      };
      existing.signedClauses += entry.clause ? 1 : 0;
      existing.signedAt = entry.signed_at || existing.signedAt;
      existing.completionPercent = totalBindingClauses > 0
        ? Math.min(
          100,
          Math.round((existing.signedClauses / totalBindingClauses) * 100),
        )
        : 100;
      existing.latestStatus = existing.completionPercent === 100
        ? "Signed"
        : "Pending";
      summary.set(key, existing);
    }

    return summary;
  }, [partyOptions, signedParties, totalBindingClauses]);

  const partySignatureHistory = useMemo(() => {
    const history = new Map<string, {
      party: MOUExecutionParty;
      signatures: Array<{
        clause: string;
        signer_name: string;
        signed_at: string;
        status: string;
        signature_metadata?: Record<string, unknown> | null;
      }>;
    }>();

    for (const party of partyOptions) {
      history.set(String(party.party_id), {
        party,
        signatures: [],
      });
    }

    for (const entry of signedParties) {
      const partyId = String(entry.party_id);
      const existing = history.get(partyId);
      const clause = entry.clause ?? "Unknown Clause";
      const record = {
        clause,
        signer_name: entry.signer_name,
        signed_at: entry.signed_at,
        status: entry.status,
        signature_metadata: entry.signature_metadata ?? null,
      };
      if (existing) {
        existing.signatures.push(record);
      } else {
        history.set(partyId, {
          party: {
            party_id: entry.party_id,
            name: entry.name,
            role: entry.role,
          },
          signatures: [record],
        });
      }
    }

    for (const entry of history.values()) {
      entry.signatures.sort((a, b) =>
        new Date(b.signed_at).getTime() - new Date(a.signed_at).getTime()
      );
    }

    return history;
  }, [partyOptions, signedParties]);

  const pendingParties = partyOptions.filter((party) => {
    const entry = partySignatureSummary.get(String(party.party_id));
    return !entry || entry.completionPercent < 100;
  });

  const activeParty =
    partyOptions.find((party) =>
      String(party.party_id) === String(selectedPartyId)
    ) ??
      partyOptions[0];

  const _partySignatureKey = (partyId: number | string, clause: string) =>
    `${String(partyId)}:${clause}`;

  const activePartySummary = partySignatureSummary.get(
    String(activeParty.party_id),
  );

  const activePartySignedClauses = useMemo(() => {
    const set = new Set<string>();
    for (const entry of signedParties) {
      if (
        String(entry.party_id) === String(activeParty.party_id) && entry.clause
      ) {
        set.add(entry.clause);
      }
    }
    return set;
  }, [signedParties, activeParty.party_id]);

  const _currentPartyMissingClauses = bindingFields.filter(
    (field) => !activePartySignedClauses.has(field),
  );

  const allSigned = Array.from(partySignatureSummary.values()).every((entry) =>
    entry.completionPercent === 100
  );

  const pendingFinalizePartiesLive = partyOptions.map((party) => {
    const signedSet = new Set(
      signedParties
        .filter((entry) => String(entry.party_id) === String(party.party_id))
        .map((entry) => entry.clause ?? ""),
    );
    const missing_clauses = bindingFields.filter((clause) =>
      !signedSet.has(clause)
    );
    return {
      party_id: party.party_id,
      name: party.name,
      role: party.role,
      missing_clauses,
    };
  }).filter((entry) => entry.missing_clauses.length > 0);

  const pendingFinalizePartiesToShow = pendingFinalizeParties.length > 0
    ? pendingFinalizeParties
    : pendingFinalizePartiesLive;

  const readyToFinalize = bindingFields.length === 0 || allSigned;
  const paymentBlocked = Boolean(
    paymentStatus?.requiresPayment && !paymentStatus?.isPaid,
  );

  const readinessMessage = readyToFinalize
    ? bindingFields.length === 0
      ? "This MOU has no designated binding clauses, so finalization can proceed immediately."
      : "All parties have signed every binding clause. Ready for cryptographic sealing."
    : `Finalization pending: ${pendingFinalizePartiesToShow.length} assigned party${
      pendingFinalizePartiesToShow.length === 1 ? "" : "ies"
    } still need${
      pendingFinalizePartiesToShow.length === 1 ? "s" : ""
    } to complete their binding clause signatures.`;

  const clauseSignatures = (field: string) =>
    signedParties.filter((entry) => entry.clause === field);

  const openSigningModal = (field: string) => {
    setSigningField(field);
    setSignerName("");
    setSignatureData(null);
    setSignatureMethod("draw");
    setError(null);
    // Clear canvas if it exists
    setTimeout(clearSignature, 50);
  };

  // Handle image upload for signature import
  const handleSignatureUpload = (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be less than 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSignatureData(reader.result as string);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const startDrawing = (e: MouseEvent | TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault(); // Prevent scrolling on touch
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    // Get computed foreground color
    ctx.strokeStyle =
      getComputedStyle(document.documentElement).getPropertyValue(
        "--foreground",
      ).trim() || "#000";

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    // Support mouse and touch events
    let clientX, clientY;
    if ("touches" in e) {
      clientX = (e as TouchEvent).touches[0].clientX;
      clientY = (e as TouchEvent).touches[0].clientY;
    } else {
      clientX = (e as MouseEvent).clientX;
      clientY = (e as MouseEvent).clientY;
    }

    ctx.beginPath();
    ctx.moveTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
    setIsDrawing(true);
  };

  const draw = (e: MouseEvent | TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault(); // Prevent scrolling on touch
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;
    if ("touches" in e) {
      clientX = (e as TouchEvent).touches[0].clientX;
      clientY = (e as TouchEvent).touches[0].clientY;
    } else {
      clientX = (e as MouseEvent).clientX;
      clientY = (e as MouseEvent).clientY;
    }

    ctx.lineTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (canvasRef.current) {
      setSignatureData(canvasRef.current.toDataURL("image/png"));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureData(null);
  };

  const verifyOnChain = async () => {
    setIsVerifyingChain(true);
    setVerificationResult(null);
    try {
      const response = await fetch(`/api/mou/${mouId}/verify-chain`);
      const data = await response.json();
      setVerificationResult(data);
    } catch (_err) {
      setVerificationResult({
        message: "Failed to connect to blockchain node or verification server.",
        is_hash_matched: false,
      });
    } finally {
      setIsVerifyingChain(false);
    }
  };

  const refreshMOUState = async () => {
    try {
      const response = await fetch(`/api/mou/${mouId}/refresh`);
      const body = await response.json().catch(() => ({}));
      if (response.ok) {
        if (Array.isArray(body?.parties)) {
          setPartyVerificationStatuses(Object.fromEntries(
            body.parties.map((
              party: {
                party_id?: number | string;
                verification_status?: string;
              },
            ) => [
              String(party.party_id),
              String(party.verification_status || "unverified"),
            ]),
          ));
        }
        if (Array.isArray(body?.mou?.signed_state?.parties)) {
          setSignedParties(body.mou.signed_state.parties);
        }
        if (body?.payment) {
          setPaymentStatus({
            isPaid: body.payment.status === "completed",
            requiresPayment: true,
            payment: body.payment,
          });
        }
        if (body?.mou?.status) {
          setStatus(body.mou.status);
        }
      }
    } catch (_err) {
      // ignore refresh errors
    }
  };

  const _openVerificationModal = async (partyId: number | string) => {
    setVerificationMessage(null);
    setError(null);
    setVerificationPartyId(partyId);
    const id = await initiateVerification(partyId);
    if (!id) return;
    setVerificationId(id);
    setVerificationOtp("");
    setVerificationModalOpen(true);
  };

  // Verification actions
  const initiateVerification = async (partyId: number | string) => {
    try {
      const res = await fetch(`/api/mou/${mouId}/verify-party`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ party_id: partyId, method: "otp" }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "Failed to start verification");
      }
      return body.verification_id;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return null;
    }
  };

  const _checkVerificationStatus = async (verificationId: string) => {
    try {
      const res = await fetch(`/api/identity/status/${verificationId}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "Failed to check verification status");
      }
      return body.status;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return null;
    }
  };

  const _getPartyVerificationStatus = (partyId: number | string) => {
    return partyVerificationStatuses[String(partyId)] ?? "unverified";
  };

  const submitVerificationOtp = async () => {
    if (!verificationId) {
      setVerificationMessage("No verification request available.");
      return;
    }
    if (!verificationOtp.trim()) {
      setVerificationMessage("Please enter the OTP code sent to your device.");
      return;
    }

    try {
      const res = await fetch(`/api/identity/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verification_id: verificationId,
          otp: verificationOtp.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "Verification failed");
      }
      setVerificationMessage("Party verified successfully.");
      setPartyVerificationStatuses((prev) => ({
        ...prev,
        [String(verificationPartyId)]: "verified",
      }));
      setVerificationModalOpen(false);
      setVerificationOtp("");
      await refreshMOUState();
    } catch (err) {
      setVerificationMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const openInviteModal = () => {
    setInviteModalOpen(true);
  };

  const handleAddParty = async () => {
    if (!addPartyName.trim()) {
      setAddPartyError("Party name is required");
      return;
    }

    setAddPartyLoading(true);
    setAddPartyError(null);

    try {
      const isDraft = initialStatus === "Draft";
      const endpoint = isDraft
        ? `/api/mou/${mouId}/add-party`
        : `/api/mou/${mouId}/add-party-amendment`;

      const body = isDraft
        ? {
          party_name: addPartyName.trim(),
          role: addPartyRole,
          approval_role: addPartyApprovalRole,
        }
        : {
          party_name: addPartyName.trim(),
          role: addPartyRole,
          reason: addPartyReason.trim(),
        };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setAddPartyModalOpen(false);
        setAddPartyName("");
        setAddPartyRole("Participant");
        setAddPartyApprovalRole("Participant");
        setAddPartyReason("");
        await refreshMOUState();
      } else {
        const err = await res.json();
        setAddPartyError(err.message || "Failed to add party");
      }
    } catch (err) {
      setAddPartyError("Network error");
    } finally {
      setAddPartyLoading(false);
    }
  };

  const openPaymentModal = () => {
    setPaymentPhoneNumber("");
    setPaymentAmount(100);
    setPaymentType("pay_per_document");
    setPaymentStatusText(null);
    setPaymentCheckoutId(null);
    setPaymentModalOpen(true);
  };

  const sendPayment = async () => {
    if (!selectedPartyId) {
      setPaymentStatusText("Please select a party for payment.");
      return;
    }
    if (!paymentPhoneNumber.trim()) {
      setPaymentStatusText("Please enter a valid phone number.");
      return;
    }
    if (paymentAmount <= 0) {
      setPaymentStatusText("Amount must be greater than 0.");
      return;
    }
    setIsSendingPayment(true);
    setPaymentStatusText(null);
    try {
      const res = await fetch(`/api/mou/${mouId}/pay`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          party_id: selectedPartyId,
          phone_number: paymentPhoneNumber,
          amount: paymentAmount,
          payment_type: paymentType,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "Failed to deduct tokens.");
      }
      setPaymentCheckoutId(body.checkout_request_id);
      setPaymentStatusText(
        `✅ Payment successful! Deducted ${
          Math.ceil(paymentAmount / 100)
        } Token(s).`,
      );
      setTimeout(() => {
        setPaymentModalOpen(false);
        refreshMOUState();
      }, 2000);
    } catch (err) {
      setPaymentStatusText(
        err instanceof Error ? err.message : "Failed to deduct tokens.",
      );
    } finally {
      setIsSendingPayment(false);
    }
  };

  const executeSignClause = async () => {
    if (isOffline) {
      setError("You are offline. Please reconnect before signing.");
      return;
    }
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

    let finalSignatureData = signatureData;
    if (signatureMethod === "type") {
      // Basic validation for typed signature
      if (!signerName || signerName.length < 2) {
        setError("Please type your full name to generate a signature.");
        return;
      }
      // Render typed name as a cursive canvas image so the data structure
      // is always a Base64 PNG — consistent with drawn and uploaded signatures
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 100;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.font = "italic 48px serif";
        ctx.fillStyle =
          getComputedStyle(document.documentElement).getPropertyValue(
            "--foreground",
          ).trim() || "#000";
        ctx.textBaseline = "middle";
        ctx.fillText(signerName, 20, 50);
        finalSignatureData = canvas.toDataURL("image/png");
      }
    } else if (signatureMethod === "upload") {
      // Uploaded image is already stored in signatureData as a data URL
      if (!finalSignatureData) {
        setError("Please upload a signature image before submitting.");
        return;
      }
    } else {
      if (!finalSignatureData) {
        setError("Please draw your signature before submitting.");
        return;
      }
    }

    const signingPartyId = hasBoundParty ? currentUserPartyId : selectedPartyId;

    setIsSigning(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/mou/${mouId}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          party_id: signingPartyId,
          signer_name: signerName.trim(),
          clause: signingField,
          variables: providedVariables,
          signature_data: finalSignatureData,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.missing && Array.isArray(result.missing)) {
          throw new Error(
            `Please provide required variables: ${
              result.missing.map((v: { label: string }) => v.label).join(", ")
            }`,
          );
        }
        throw new Error(result.message || "Failed to record party signature");
      }

      if (Array.isArray(result.signed_state?.parties)) {
        setSignedParties(result.signed_state.parties);
      } else {
        const normalizedPartyId = signingPartyId ?? 0;
        const updatedEntry = {
          party_id: normalizedPartyId,
          name: activeParty?.name || "Counterparty Representative",
          role: activeParty?.role || "Participant",
          signer_name: signerName.trim(),
          signed_at: new Date().toISOString(),
          status: "Signed",
          clause: signingField,
        };
        setSignedParties((prev) => [
          ...prev.filter((entry) =>
            !(
              String(entry.party_id) === String(normalizedPartyId) &&
              entry.clause === signingField
            )
          ),
          updatedEntry,
        ]);
      }

      setPendingFinalizeParties([]);
      setSigningField(null);
      setError(null);
      setSuccess("Party signature recorded successfully.");
    } catch (err) {
      const errMessage = err instanceof Error
        ? err.message
        : "Failed to record party signature";
      setError(errMessage);
    } finally {
      setIsSigning(false);
    }
  };

  const executeFinalSealing = async () => {
    if (isOffline) {
      setError("You are offline. Please reconnect before sealing.");
      return;
    }
    setIsSealing(true);
    setError(null);
    setSuccess(null);
    setPendingFinalizeParties([]);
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
        signature_metadata: entry.signature_metadata,
      }));
      const response = await fetch(`/api/mou/${mouId}/finalize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signed_state: { signatories } }),
      });

      const result = await response.json();
      if (!response.ok) {
        if (Array.isArray(result.pending_parties)) {
          setPendingFinalizeParties(result.pending_parties);
        }
        throw new Error(result.message || "Failed to finalize MOU");
      }

      if (result.blockchain_tx_hash) {
        setTxHash(result.blockchain_tx_hash);
      }

      if (result.pqc_hash) {
        setPqcHash(result.pqc_hash);
      }

      setStatus(result.status);
      setSuccess(
        "Agreement cryptographically sealed using ML-DSA-65 signature chain!",
      );
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3000);

      // Refresh audit logs
      if (result.audit_entry) {
        setAuditLogs((prev) => [result.audit_entry, ...prev]);
      }

      // Try lightweight refresh first: fetch latest signed_state and audit logs
      try {
        const resp = await fetch(`/api/mou/${mouId}/refresh`);
        if (resp.ok) {
          const data = await resp.json();
          if (data?.mou?.signed_state?.parties) {
            setSignedParties(data.mou.signed_state.parties);
          }
          if (Array.isArray(data?.audit_logs)) {
            setAuditLogs(data.audit_logs.concat(auditLogs));
          }
          // Use server-provided pending parties and readiness if available
          if (Array.isArray(data?.pending_parties)) {
            setPendingFinalizeParties(data.pending_parties);
          }
          if (typeof data?.ready_to_finalize === "boolean") {
            if (data.ready_to_finalize) setPendingFinalizeParties([]);
          }
        } else {
          // fallback to full reload
          setTimeout(() => globalThis.location.reload(), 1000);
        }
      } catch (_) {
        setTimeout(() => globalThis.location.reload(), 1000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate seal");
    } finally {
      setIsSealing(false);
    }
  };

  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const exportToPDF = async () => {
    setIsExportingPDF(true);
    try {
      // 1. Dynamically load html2pdf.js from CDN to avoid huge bundle
      // @ts-ignore html2pdf is attached to window/globalThis
      if (!globalThis.html2pdf) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src =
            "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("Failed to load PDF library"));
          document.head.appendChild(script);
        });
      }

      // 2. Create an invisible container for the print layout
      const printContainer = document.createElement("div");
      printContainer.style.position = "absolute";
      printContainer.style.top = "-9999px";
      printContainer.style.left = "-9999px";
      printContainer.style.width = "800px";
      printContainer.style.padding = "40px";
      printContainer.style.backgroundColor = "#fff";
      printContainer.style.color = "#000";
      printContainer.style.fontFamily = "serif";

      // 3. Construct the HTML
      let html = `
        <div style="position: relative; z-index: 1;">
          <h1 style="text-align: center; font-size: 24px; font-weight: bold; margin-bottom: 20px;">MEMORANDUM OF UNDERSTANDING</h1>
          <h2 style="text-align: center; font-size: 18px; margin-bottom: 40px;">${
        mouId.split("-")[0].toUpperCase()
      }</h2>
          <div style="font-size: 14px; line-height: 1.6; margin-bottom: 40px;">
            ${contentHtml || clauses.description || "No content provided."}
          </div>
        </div>
      `;

      // 4. Add Watermark if active
      if (status === "Active") {
        html += `
          <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-45deg); font-size: 120px; color: rgba(16, 185, 129, 0.1); font-weight: bold; z-index: 0; pointer-events: none; white-space: nowrap; font-family: sans-serif;">
            SEALED COPY
          </div>
        `;
      }

      // 5. Add Audit Page
      html += `
        <div class="html2pdf__page-break"></div>
        <div style="font-family: sans-serif; margin-top: 40px;">
          <h2 style="font-size: 18px; border-bottom: 2px solid #ccc; padding-bottom: 10px; margin-bottom: 20px;">CRYPTOGRAPHIC AUDIT TRAIL</h2>
          <p><strong>MOU ID:</strong> ${mouId}</p>
          <p><strong>Status:</strong> ${status}</p>
          ${
        blockchainTxHash
          ? `<p><strong>Polygon Anchor Hash:</strong> ${blockchainTxHash}</p>`
          : ""
      }
          <h3 style="margin-top: 30px; font-size: 14px;">Signatures Log</h3>
          <ul style="list-style: none; padding: 0;">
      `;

      if (signedParties.length > 0) {
        signedParties.forEach((sig) => {
          html += `
            <li style="margin-bottom: 15px; padding: 10px; background: #f9f9f9; border: 1px solid #eee;">
              <strong>${sig.name} (${sig.role})</strong><br/>
              Signed Clause: ${sig.clause}<br/>
              Time: ${new Date(sig.signed_at).toLocaleString()}
            </li>
          `;
        });
      } else {
        html += `<li>No signatures recorded yet.</li>`;
      }

      html += `</ul></div>`;
      printContainer.innerHTML = html;
      document.body.appendChild(printContainer);

      // 6. Generate PDF
      const opt = {
        margin: 10,
        filename: `MOU_${mouId}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };

      // @ts-ignore html2pdf is attached to window/globalThis
      await globalThis.html2pdf().set(opt).from(printContainer).save();

      // Cleanup
      document.body.removeChild(printContainer);
    } catch (err) {
      console.error(err);
      setError("Failed to generate PDF. Check console.");
    } finally {
      setIsExportingPDF(false);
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

  if (showEditor) {
    return (
      <div class="h-[calc(100vh-8rem)] min-h-[600px] border border-border/10 rounded-2xl overflow-hidden shadow-2xl relative bg-background z-20">
        <button
          type="button"
          onClick={() => setShowEditor(false)}
          class="absolute top-3 left-4 z-50 text-xs font-bold text-muted-foreground hover:text-white flex items-center gap-2 bg-background/50 px-3 py-1.5 rounded-lg border border-border/10 transition-colors"
        >
          ← Back to Execution Hub
        </button>
        <div class="pt-12 h-full">
          <MOUEditor
            mouId={mouId}
            isLocked={status !== "Draft" && status !== "Pending Approval"}
          />
        </div>
      </div>
    );
  }

  return (
    <div class="space-y-10 relative">
      {/* Quick Jump FAB */}
      <button
        type="button"
        onClick={() => setIsChatOpen(true)}
        class="fixed bottom-24 right-8 z-50 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-2xl shadow-accent/30 flex items-center justify-center hover:scale-105 transition-all"
        title="Live Negotiation Chat"
      >
        <svg
          class="w-6 h-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
          />
        </svg>
      </button>
      <div class="fixed bottom-8 right-8 z-50 flex flex-col-reverse gap-3 items-end group">
        <button
          type="button"
          class="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-2xl shadow-primary/30 flex items-center justify-center hover:scale-105 transition-all"
        >
          <svg
            class="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 10l7-7m0 0l7 7m-7-7v18"
            />
          </svg>
        </button>
        <div class="flex-col gap-2 items-end hidden group-hover:flex animate-fade-in pb-2">
          <a
            href="#obligations"
            class="px-4 py-2 rounded-full bg-background/80 backdrop-blur-md border border-border/50 text-xs font-bold uppercase tracking-widest hover:bg-primary/20 transition-colors shadow-lg"
          >
            Obligations
          </a>
          <a
            href="#parties"
            class="px-4 py-2 rounded-full bg-background/80 backdrop-blur-md border border-border/50 text-xs font-bold uppercase tracking-widest hover:bg-primary/20 transition-colors shadow-lg"
          >
            Parties
          </a>
          <a
            href="#audit-log"
            class="px-4 py-2 rounded-full bg-background/80 backdrop-blur-md border border-border/50 text-xs font-bold uppercase tracking-widest hover:bg-primary/20 transition-colors shadow-lg"
          >
            Audit Ledger
          </a>
        </div>
      </div>

      {/* Document Editor Prompt (Drafts only) */}
      {(status === "Draft" || status === "Pending Approval") && (
        <div class="bg-primary/10 border border-primary/30 rounded-2xl p-6 flex items-center justify-between gap-4">
          <div>
            <h3 class="text-lg font-serif font-bold text-primary">
              Document Editor
            </h3>
            <p class="text-sm text-primary/80 mt-1">
              Draft the actual contents of the MOU. Add clauses, use M-Guru AI,
              and manage versions before final sign-off.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowEditor(true)}
            class="shrink-0 px-6 py-3 font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl transition-all shadow-lg shadow-primary/20"
          >
            Open Editor →
          </button>
        </div>
      )}

      {/* Success/Error Toasts */}
      {success && (
        <div class="fixed bottom-6 right-6 z-50 px-6 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold text-sm shadow-lg animate-in slide-in-from-bottom-4">
          {success}
        </div>
      )}
      {error && (
        <div class="fixed bottom-6 right-6 z-50 px-6 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-semibold text-sm shadow-lg animate-in slide-in-from-bottom-4">
          {error}
          <button onClick={() => setError(null)} class="ml-3 underline">
            dismiss
          </button>
        </div>
      )}

      {/* === LIFECYCLE ACTION BUTTONS === */}

      {/* Draft → Submit for Approval */}
      {status === "Draft" && (
        <div class="bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/30 rounded-2xl p-6">
          <div class="flex items-center justify-between gap-4">
            <div>
              <h3 class="text-lg font-serif font-bold text-amber-400">
                Ready to Submit?
              </h3>
              <p class="text-sm text-amber-400/80 mt-1">
                Once you've added parties and drafted content, submit for
                approval to proceed.
              </p>
            </div>
            <div class="flex items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  if (!confirm("Delete this draft agreement? This cannot be undone.")) return;
                  try {
                    const res = await fetch(`/api/mou/${mouId}/delete`, { method: "DELETE" });
                    if (res.ok) {
                      globalThis.location.href = "/mou";
                    } else {
                      const data = await res.json();
                      alert(data.message || data.error || "Failed to delete");
                    }
                  } catch {
                    alert("Failed to delete agreement");
                  }
                }}
                class="shrink-0 px-4 py-3 font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500 hover:text-white rounded-xl transition-all"
              >
                🗑 Delete Draft
              </button>
              <button
                type="button"
                onClick={submitForApproval}
                disabled={isSubmitting}
                class="shrink-0 px-6 py-3 font-bold bg-amber-500 hover:bg-amber-600 text-black rounded-xl transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "Submit for Approval →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active → Actions */}
      {status === "Active" && (
        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setShowStampModal(true)}
            class="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 font-semibold text-sm transition-all"
          >
            <svg
              class="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
            Register E-Stamp
          </button>
          <button
            type="button"
            onClick={() => setShowTerminateModal(true)}
            class="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 font-semibold text-sm transition-all"
          >
            <svg
              class="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
              />
            </svg>
            Terminate Agreement
          </button>
        </div>
      )}

      {/* === TERMINATE MODAL === */}
      {showTerminateModal && (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          onClick={() => setShowTerminateModal(false)}
        >
          <div
            class="bg-background border border-border/40 rounded-2xl p-6 w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 class="text-lg font-serif font-bold text-foreground mb-2">
              Terminate Agreement
            </h3>
            <p class="text-sm text-muted-foreground mb-4">
              This action cannot be undone. All parties will be notified.
            </p>
            <textarea
              value={terminateReason}
              onInput={(e) =>
                setTerminateReason((e.target as HTMLTextAreaElement).value)}
              placeholder="Reason for termination (required)..."
              class="w-full px-4 py-3 rounded-xl bg-background border border-border/40 text-foreground text-sm resize-none h-24 focus:outline-none focus:border-rose-500/50"
            />
            <div class="flex gap-3 mt-4 justify-end">
              <button
                type="button"
                onClick={() => setShowTerminateModal(false)}
                class="px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={terminateMOU}
                disabled={isTerminating || !terminateReason.trim()}
                class="px-6 py-2 rounded-xl bg-rose-500 text-white font-bold text-sm hover:bg-rose-600 transition-all disabled:opacity-50"
              >
                {isTerminating ? "Terminating..." : "Confirm Termination"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === STAMP MODAL === */}
      {showStampModal && (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          onClick={() => setShowStampModal(false)}
        >
          <div
            class="bg-background border border-border/40 rounded-2xl p-6 w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 class="text-lg font-serif font-bold text-foreground mb-2">
              Register E-Stamp
            </h3>
            <p class="text-sm text-muted-foreground mb-4">
              Enter the e-stamp details from the Kenya Revenue Authority.
            </p>
            <div class="space-y-3">
              <input
                type="text"
                value={stampRef}
                onInput={(e) =>
                  setStampRef((e.target as HTMLInputElement).value)}
                placeholder="Stamp Reference (required)"
                class="w-full px-4 py-3 rounded-xl bg-background border border-border/40 text-foreground text-sm focus:outline-none focus:border-primary/50"
              />
              <input
                type="text"
                value={stampKraRef}
                onInput={(e) =>
                  setStampKraRef((e.target as HTMLInputElement).value)}
                placeholder="KRA Receipt Number"
                class="w-full px-4 py-3 rounded-xl bg-background border border-border/40 text-foreground text-sm focus:outline-none focus:border-primary/50"
              />
              <input
                type="number"
                value={stampDuty}
                onInput={(e) =>
                  setStampDuty((e.target as HTMLInputElement).value)}
                placeholder="KRA Duty Amount (KES)"
                class="w-full px-4 py-3 rounded-xl bg-background border border-border/40 text-foreground text-sm focus:outline-none focus:border-primary/50"
              />
            </div>
            <div class="flex gap-3 mt-4 justify-end">
              <button
                type="button"
                onClick={() => setShowStampModal(false)}
                class="px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={registerStamp}
                disabled={isStamping || !stampRef.trim()}
                class="px-6 py-2 rounded-xl bg-emerald-500 text-white font-bold text-sm hover:bg-emerald-600 transition-all disabled:opacity-50"
              >
                {isStamping ? "Registering..." : "Register Stamp"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Celebration Overlay */}
      {showCelebration && (
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm pointer-events-none">
          <div class="animate-stampDrop text-primary transform drop-shadow-[0_0_30px_hsl(var(--primary)/0.7)]">
            <svg viewBox="0 0 400 200" class="w-[300px] md:w-[500px]">
              <path
                d="M20 100 L100 20 L380 20 L300 180 L20 180 Z"
                fill="none"
                stroke="currentColor"
                stroke-width="8"
                stroke-linejoin="round"
              />
              <path
                d="M40 100 L110 40 L360 40 L290 160 L40 160 Z"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-opacity="0.5"
              />
              <text
                x="200"
                y="118"
                font-family="serif"
                font-weight="900"
                font-size="64"
                text-anchor="middle"
                fill="currentColor"
                letter-spacing="4"
              >
                SEALED
              </text>
            </svg>
          </div>
          <style>
            {`
            @keyframes stampDrop {
              0%   { transform: translateY(-200px) rotate(-15deg) scale(2); opacity: 0; }
              60%  { transform: translateY(0) rotate(3deg) scale(0.9); opacity: 1; }
              80%  { transform: translateY(0) rotate(-1deg) scale(1.05); }
              100% { transform: translateY(0) rotate(0deg) scale(1); }
            }
            .animate-stampDrop {
              animation: stampDrop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
            }
          `}
          </style>
        </div>
      )}

      {/* Offline Warning Banner */}
      {isOffline && (
        <div class="flex items-center gap-3 bg-amber-500/15 border border-amber-500/40 text-amber-200 rounded-lg px-4 py-3 text-sm font-semibold">
          <svg
            class="w-5 h-5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width={2}
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
          </svg>
          <span>
            You are offline — signing, sealing, and verification actions are
            disabled until your connection is restored.
          </span>
        </div>
      )}
      {/* 1. Split Signing Interface */}
      {status !== "Active" && status !== "Expired" && status !== "Terminated" &&
        (
          <section class="backdrop-blur-xl rounded-[2rem] p-8 border border-border/40 shadow-2xl relative overflow-hidden group space-y-6 bg-background/40 backdrop-blur-xl">
            <div class="border-b border-border/10 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 class="text-3xl font-black font-serif uppercase tracking-tight flex items-center gap-4">
                  Split Sign-Off Console
                  {timeLeft && (
                    <span class="inline-flex items-center gap-2 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-rose-500 border border-rose-500/20">
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      {timeLeft.days}d {timeLeft.hours}h{" "}
                      {timeLeft.mins}m Remaining
                    </span>
                  )}
                </h3>
                <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground mt-1">
                  Verify and execute consent on individual binding clauses.
                </p>
              </div>
              <button
                type="button"
                onClick={openInviteModal}
                class="inline-flex items-center gap-2 px-6 py-3 font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl transition-all shadow-lg shadow-primary/20 text-xs"
              >
                Send Invite
              </button>
              <button
                type="button"
                onClick={openPaymentModal}
                class="inline-flex items-center gap-2 px-6 py-3 font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl transition-all shadow-lg shadow-amber-600/20 text-xs"
              >
                💳 Pay Now
              </button>
            </div>

            {error && (
              <div class="p-4 bg-red-950/20 text-red-500 border border-red-500 text-xs font-bold uppercase tracking-widest">
                {error}
              </div>
            )}

            {success && (
              <div class="p-4 bg-primary/10 text-primary border border-primary text-xs font-bold uppercase tracking-widest animate-pulse">
                {success}
              </div>
            )}

            <div class="p-6 rounded-2xl border border-border/10 bg-background/40 backdrop-blur-xl shadow-2xl relative overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
              <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 class="text-lg font-black uppercase tracking-widest text-foreground font-serif">
                    Execution Hub
                  </h3>
                  <p class="text-xs text-muted-foreground mt-1">
                    Multiparty consensus and signature status.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openInviteModal}
                  class="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring gap-2 group"
                >
                  <svg
                    class="h-4 w-4 transition-transform group-hover:scale-110"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  Invite Counterparty
                </button>
              </div>

              <div class="grid gap-4 sm:grid-cols-2 relative z-10">
                {Array.from(partySignatureSummary.values()).map((summary) => {
                  const {
                    party,
                    signedClauses,
                    completionPercent,
                    latestStatus,
                  } = summary;
                  const isSigned = latestStatus === "Signed";

                  // Smart Variables Logic
                  const requiredVars = (bindingMetadata?.variables as Record<
                    string,
                    { key: string; label: string }[]
                  >)?.[String(party.party_id)] || [];
                  const isCurrentUserParty =
                    String(party.party_id) === String(currentUserPartyId);

                  return (
                    <div
                      key={`${party.party_id}-${party.name}`}
                      class={`flex flex-col gap-4 rounded-xl border p-4 backdrop-blur-sm transition-all duration-300 hover:shadow-lg ${
                        isSigned
                          ? "border-primary/50 bg-primary/10"
                          : "border-border/10 bg-foreground/5 hover:border-border/20"
                      }`}
                    >
                      <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0 flex-1">
                          <p class="text-sm font-bold uppercase tracking-widest text-foreground truncate">
                            {party.name}
                          </p>
                          <p class="text-xs text-muted-foreground truncate mt-0.5">
                            {party.role}
                          </p>
                          {/* Verification + Approval + Invite Badges */}
                          <div class="flex flex-wrap gap-1.5 mt-2">
                            {/* Verification Badge */}
                            {(() => {
                              const vStatus = partyVerificationStatuses[
                                String(party.party_id)
                              ] ||
                                "unverified";
                              const isVerified = vStatus === "verified";
                              return (
                                <span
                                  class={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                                    isVerified
                                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                      : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                                  }`}
                                  title={`Identity: ${vStatus}`}
                                >
                                  {isVerified ? "✓" : "✗"} ID{" "}
                                  {isVerified ? "Verified" : "Unverified"}
                                </span>
                              );
                            })()}
                            {/* Approval Badge */}
                            {(() => {
                              const aInfo =
                                partyApprovalStatuses[String(party.party_id)];
                              if (!aInfo) return null;
                              const role = aInfo.approval_role;
                              const aStatus = aInfo.approval_status;
                              if (role === "Participant") {
                                return null;
                              }
                              const isApproved = aStatus === "Approved";
                              const isRejected = aStatus === "Rejected";
                              return (
                                <span
                                  class={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                                    isApproved
                                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                      : isRejected
                                      ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                      : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                                  }`}
                                  title={`${role}: ${aStatus}`}
                                >
                                  {isApproved ? "✓" : isRejected ? "✗" : "⏳"}
                                  {" "}
                                  {role} {isApproved
                                    ? "Approved"
                                    : isRejected
                                    ? "Rejected"
                                    : "Pending"}
                                </span>
                              );
                            })()}
                            {/* Approve/Reject Buttons (Admin only, for Approver/Reviewer roles) */}
                            {(() => {
                              const aInfo =
                                partyApprovalStatuses[String(party.party_id)];
                              if (!aInfo) {
                                return null;
                              }
                              if (aInfo.approval_role === "Participant") {
                                return null;
                              }
                              if (
                                aInfo.approval_status === "Approved" ||
                                aInfo.approval_status === "Rejected"
                              ) {
                                return null;
                              }
                              if (status !== "Pending Approval") {
                                return null;
                              }
                              return (
                                <div class="flex gap-1.5 mt-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      approveParty(
                                        String(party.party_id),
                                        true,
                                      )}
                                    class="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold uppercase tracking-wider hover:bg-emerald-500/20 transition-colors"
                                  >
                                    ✓ Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      approveParty(
                                        String(party.party_id),
                                        false,
                                      )}
                                    class="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[9px] font-bold uppercase tracking-wider hover:bg-rose-500/20 transition-colors"
                                  >
                                    ✗ Reject
                                  </button>
                                </div>
                              );
                            })()}
                            {/* Invite Status Badge */}
                            {(() => {
                              const iStatus =
                                partyInviteStatuses[String(party.party_id)] ||
                                "pending";
                              const isAccepted = iStatus === "accepted";
                              const isSent = iStatus === "sent";
                              return (
                                <span
                                  class={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                                    isAccepted
                                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                      : isSent
                                      ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
                                      : "bg-muted text-muted-foreground border-border/30"
                                  }`}
                                  title={`Invite: ${iStatus}`}
                                >
                                  📨 {isAccepted
                                    ? "Accepted"
                                    : isSent
                                    ? "Invite Sent"
                                    : "Not Invited"}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                        <div class="flex flex-col items-end gap-2">
                          <span
                            class={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${
                              isSigned
                                ? "bg-primary/20 text-primary border border-primary/30"
                                : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                            }`}
                          >
                            {isSigned ? "Signed" : "Pending"}
                          </span>
                          {/* Invite Button for this party */}
                          {partyInviteStatuses[String(party.party_id)] !==
                              "accepted" && (
                            <button
                              type="button"
                              onClick={() => {
                                setInviteModalOpen(true);
                              }}
                              class="text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors"
                              title={`Invite ${party.name}`}
                            >
                              📨 Invite
                            </button>
                          )}
                        </div>
                      </div>

                      {requiredVars.length > 0 && (
                        <div class="pt-2 border-t border-border/5">
                          <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1">
                            <svg
                              class="w-3 h-3 text-amber-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                              />
                            </svg>
                            Required Variables
                          </p>
                          {isCurrentUserParty
                            ? (
                              <div class="space-y-2">
                                {requiredVars.map((v) => (
                                  <div key={v.key} class="flex flex-col gap-1">
                                    <label class="text-[9px] font-bold text-muted-foreground">
                                      {v.label}
                                    </label>
                                    <input
                                      type="text"
                                      placeholder={`Enter ${v.label}`}
                                      value={providedVariables[v.key] || ""}
                                      onInput={(e) =>
                                        setProvidedVariables((prev) => ({
                                          ...prev,
                                          [v.key]:
                                            (e.target as HTMLInputElement)
                                              .value,
                                        }))}
                                      class="w-full bg-background/50 border border-border/10 rounded-md px-2 py-1.5 text-xs text-foreground focus:border-primary focus:outline-none"
                                    />
                                  </div>
                                ))}
                              </div>
                            )
                            : (
                              <div class="flex flex-wrap gap-1">
                                {requiredVars.map((v) => (
                                  <span
                                    key={v.key}
                                    class="text-[9px] px-1.5 py-0.5 rounded bg-background/30 border border-border/5 text-muted-foreground"
                                  >
                                    {v.label}
                                  </span>
                                ))}
                              </div>
                            )}
                        </div>
                      )}

                      {(() => {
                        const historyEntry = partySignatureHistory.get(
                          String(party.party_id),
                        );
                        if (
                          historyEntry && historyEntry.signatures.length > 0
                        ) {
                          return (
                            <div class="pt-2 border-t border-border/5 text-[10px]">
                              <p class="uppercase tracking-widest text-muted-foreground mb-2">
                                Signatures
                              </p>
                              <ul class="space-y-1.5">
                                {historyEntry.signatures.map((sig) => (
                                  <li
                                    key={sig.clause}
                                    class="flex items-center gap-2"
                                  >
                                    <span class="text-emerald-400 font-bold">
                                      ✓
                                    </span>
                                    <span class="font-medium truncate">
                                      {getFieldLabel(sig.clause)}
                                    </span>
                                    <span class="text-muted-foreground truncate max-w-[100px]">
                                      by {sig.signer_name}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        }
                        return null;
                      })()}

                      <div class="space-y-2 mt-auto pt-2 border-t border-border/5">
                        <div class="flex items-center justify-between gap-3">
                          <span class="text-[9px] uppercase tracking-widest text-muted-foreground">
                            Clauses Signed
                          </span>
                          <span class="text-[10px] font-bold text-foreground">
                            {signedClauses}/{totalBindingClauses}
                          </span>
                        </div>
                        <div class="h-1.5 rounded-full bg-background/50 overflow-hidden border border-border/5">
                          <div
                            class={`h-full rounded-full transition-all duration-500 ease-out ${
                              completionPercent === 100
                                ? "bg-primary shadow-[0_0_10px_hsl(var(--primary)/0.5)]"
                                : "bg-amber-500"
                            }`}
                            style={{ width: `${completionPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {pendingParties.length > 0 && (
                <p class="mt-4 text-[10px] uppercase tracking-widest text-muted-foreground text-center relative z-10">
                  Awaiting signature from {pendingParties.length}{" "}
                  party{pendingParties.length === 1 ? "" : "ies"}.
                </p>
              )}
              <button
                type="button"
                onClick={() => setAddPartyModalOpen(true)}
                class="mt-4 w-full py-3 px-4 rounded-xl border-2 border-dashed border-border/30 hover:border-primary/50 hover:bg-primary/5 transition-all text-sm font-bold text-muted-foreground hover:text-primary flex items-center justify-center gap-2"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                {initialStatus === "Draft"
                  ? "Add Party to Draft"
                  : "Propose Adding Party (Amendment)"}
              </button>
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
                  <section class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <h4 class="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4">
                      Party Signature Audit History
                    </h4>
                    <div class="grid gap-4 md:grid-cols-2">
                      {Array.from(partySignatureHistory.values()).map((
                        entry,
                      ) => (
                        <div
                          key={String(entry.party.party_id)}
                          class="rounded-2xl border border-border/30 bg-background/10 p-4"
                        >
                          <div class="flex items-center justify-between gap-3 mb-3">
                            <div>
                              <p class="font-semibold">{entry.party.name}</p>
                              <p class="text-[11px] text-muted-foreground">
                                {entry.party.role}
                              </p>
                            </div>
                            <span class="text-[10px] uppercase tracking-widest px-2 py-1 rounded-full bg-foreground text-background">
                              {entry.signatures.length} signatures
                            </span>
                          </div>
                          {entry.signatures.length === 0
                            ? (
                              <p class="text-xs text-muted-foreground">
                                No clause signatures captured yet.
                              </p>
                            )
                            : (
                              <ul class="space-y-3 text-xs">
                                {entry.signatures.map((signature) => (
                                  <li
                                    key={`${
                                      String(entry.party.party_id)
                                    }-${signature.clause}`}
                                    class="rounded-xl border border-border/20 bg-background/80 p-3"
                                  >
                                    <p class="font-semibold">
                                      {getFieldLabel(signature.clause)}
                                    </p>
                                    <p class="text-[11px] text-muted-foreground">
                                      Signed by {signature.signer_name} on{" "}
                                      {new Date(signature.signed_at)
                                        .toLocaleString()}
                                    </p>
                                    <p class="text-[11px] uppercase tracking-widest mt-2 text-foreground">
                                      {signature.status}
                                    </p>
                                  </li>
                                ))}
                              </ul>
                            )}
                        </div>
                      ))}
                    </div>
                  </section>
                  {bindingFields.map((field) => {
                    const isSigned = activePartySignedClauses.has(field);
                    return (
                      <div
                        key={field}
                        class={`p-6 border-2 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                          isSigned
                            ? "border-primary bg-primary/5"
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
                          {activePartySignedClauses.has(field)
                            ? (
                              <div class="flex flex-col gap-2">
                                <span class="text-xs font-black uppercase tracking-widest text-primary bg-primary/10 px-3 py-2 border border-primary/20 inline-flex items-center gap-2">
                                  {activeParty.name}{" "}
                                  has already signed this clause
                                </span>
                                <p class="text-[11px] text-muted-foreground">
                                  {clauseSignatures(field).length}{" "}
                                  party signature(s) recorded.
                                </p>
                              </div>
                            )
                            : (
                              <button
                                type="button"
                                onClick={() => openSigningModal(field)}
                                disabled={Object.keys(partyVerificationStatuses)
                                      .length > 0 && partyOptions.some((p) =>
                                    String(p.party_id) ===
                                      String(currentUserPartyId) &&
                                    partyVerificationStatuses[
                                        String(p.party_id)
                                      ] !== "verified")}
                                class={`btn text-xs px-6 py-3 ${
                                  Object.keys(partyVerificationStatuses)
                                        .length > 0 && partyOptions.some((p) =>
                                        String(p.party_id) ===
                                          String(currentUserPartyId) &&
                                        partyVerificationStatuses[
                                            String(p.party_id)
                                          ] !== "verified"
                                      )
                                    ? "bg-gray-500 cursor-not-allowed opacity-50"
                                    : "border-rose-500 bg-rose-600 hover:bg-rose-700 text-white"
                                }`}
                                title={Object.keys(partyVerificationStatuses)
                                        .length > 0 && partyOptions.some((p) =>
                                      String(p.party_id) ===
                                        String(currentUserPartyId) &&
                                      partyVerificationStatuses[
                                          String(p.party_id)
                                        ] !== "verified")
                                  ? "Verify your identity before signing."
                                  : "Sign this clause"}
                              >
                                {Object.keys(partyVerificationStatuses).length >
                                      0 && partyOptions.some((p) =>
                                      String(p.party_id) ===
                                        String(currentUserPartyId) &&
                                      partyVerificationStatuses[
                                          String(p.party_id)
                                        ] !== "verified"
                                    )
                                  ? "🔒 Verify Identity First"
                                  : "Execute Consent"}
                              </button>
                            )}
                          {clauseSignatures(field).length > 0 && (
                            <div class="mt-4 space-y-3 border-t border-border/5 pt-4">
                              <p class="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                                Recorded Signatures ({clauseSignatures(field)
                                  .length})
                              </p>
                              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {clauseSignatures(field).map((sig, i) => (
                                  <div
                                    key={i}
                                    class="bg-background/40 rounded-xl p-4 border border-border/5 flex flex-col gap-3"
                                  >
                                    <div class="flex items-center justify-between">
                                      <p class="text-sm font-bold text-foreground truncate">
                                        {sig.name}
                                      </p>
                                      <span class="text-[10px] text-primary font-bold bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20 flex-shrink-0">
                                        Verified Seal
                                      </span>
                                    </div>

                                    {sig.signature_metadata?.signature_data
                                      ? (
                                        <div class="h-16 w-full bg-foreground/5 rounded-lg border border-border/10 flex items-center justify-center p-2 overflow-hidden pointer-events-none">
                                          {/* Some canvas signatures might be black, we invert them if the theme is dark. We just use CSS invert for now. */}
                                          <img
                                            src={sig.signature_metadata
                                              .signature_data as string}
                                            alt="Signature"
                                            class="max-h-full max-w-full object-contain filter invert opacity-90"
                                          />
                                        </div>
                                      )
                                      : (
                                        <div class="h-16 w-full bg-foreground/5 rounded-lg border border-border/10 flex items-center justify-center px-4 overflow-hidden pointer-events-none">
                                          <span class="text-2xl font-serif italic text-foreground opacity-90 truncate">
                                            {sig.signer_name}
                                          </span>
                                        </div>
                                      )}

                                    <div class="flex justify-between items-center text-[10px] text-muted-foreground">
                                      <span class="truncate pr-2">
                                        {sig.role}
                                      </span>
                                      <span class="flex-shrink-0">
                                        {new Date(sig.signed_at)
                                          .toLocaleDateString()}{" "}
                                        {new Date(sig.signed_at)
                                          .toLocaleTimeString([], {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Inline Signing Modal/Overlay */}
            {signingField && (
              <div class="rounded-2xl border border-border/10 bg-background/60 backdrop-blur-xl shadow-2xl overflow-hidden animate-slide-up">
                <div class="p-6 border-b border-border/5 bg-background/40">
                  <h4 class="font-black font-serif text-lg uppercase tracking-wider text-foreground">
                    Sign & Authorize
                  </h4>
                  <p class="text-xs text-muted-foreground mt-1">
                    Cryptographically sign:{" "}
                    <strong class="text-foreground">
                      {getFieldLabel(signingField)}
                    </strong>
                  </p>
                </div>

                <div class="p-6 space-y-6">
                  {/* Party Selector */}
                  <div class="space-y-1.5">
                    <label class="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Signing on behalf of
                    </label>
                    <select
                      value={selectedPartyId ?? 0}
                      onChange={(e) =>
                        setSelectedPartyId(
                          (e.currentTarget as HTMLSelectElement).value,
                        )}
                      disabled={hasBoundParty}
                      class="w-full px-4 py-3 rounded-xl border border-border/10 bg-background/40 text-foreground text-sm focus:border-primary focus:outline-none transition-colors disabled:opacity-50"
                    >
                      {partyOptions.map((party) => (
                        <option key={party.party_id} value={party.party_id}>
                          {party.name} ({party.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Signature Input Methods */}
                  <div class="space-y-4">
                    {/* Signature Method Tabs */}
                    <div class="flex gap-1.5 p-1 rounded-xl bg-background/40 border border-border/5">
                      <button
                        type="button"
                        onClick={() => setSignatureMethod("draw")}
                        class={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                          signatureMethod === "draw"
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
                        }`}
                      >
                        ✏️ Draw
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSignatureMethod("type");
                          setSignatureData(null);
                        }}
                        class={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                          signatureMethod === "type"
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
                        }`}
                      >
                        🔤 Type
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSignatureMethod("upload");
                          setSignatureData(null);
                          setTimeout(clearSignature, 50);
                        }}
                        class={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                          signatureMethod === "upload"
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
                        }`}
                      >
                        📷 Upload
                      </button>
                    </div>

                    {signatureMethod === "draw" && (
                      <div class="space-y-2">
                        <div class="relative w-full h-40 bg-foreground/5 border border-border/10 rounded-xl overflow-hidden cursor-crosshair">
                          <canvas
                            ref={canvasRef}
                            width={400}
                            height={160}
                            class="w-full h-full touch-none"
                            onMouseDown={startDrawing}
                            onMouseMove={draw}
                            onMouseUp={stopDrawing}
                            onMouseOut={stopDrawing}
                            onTouchStart={startDrawing}
                            onTouchMove={draw}
                            onTouchEnd={stopDrawing}
                          />
                          {!signatureData && !isDrawing && (
                            <div class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 text-foreground font-serif text-2xl italic select-none">
                              Sign here
                            </div>
                          )}
                        </div>
                        <div class="flex justify-between items-center px-1">
                          <button
                            type="button"
                            onClick={clearSignature}
                            class="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
                          >
                            Clear Pad
                          </button>
                          {signatureData && (
                            <span class="text-[10px] text-primary uppercase tracking-widest flex items-center gap-1">
                              <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                              {" "}
                              Valid Captured
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {signatureMethod === "type" && (
                      <div class="space-y-4">
                        <div>
                          <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1.5">
                            Full Name to Sign
                          </label>
                          <input
                            type="text"
                            placeholder="Jane Doe"
                            value={signerName}
                            onInput={(e) =>
                              setSignerName(
                                (e.target as HTMLInputElement).value,
                              )}
                            class="w-full px-4 py-3 rounded-xl border border-border/10 bg-background/40 text-foreground text-sm focus:border-primary focus:outline-none transition-colors"
                          />
                        </div>
                        <div class="w-full h-32 bg-foreground/5 border border-border/10 rounded-xl flex items-center justify-center overflow-hidden">
                          <span class="font-serif italic text-4xl text-foreground opacity-90 truncate px-4">
                            {signerName || "Signature Preview"}
                          </span>
                        </div>
                      </div>
                    )}

                    {signatureMethod === "upload" && (
                      <div class="space-y-3">
                        <p class="text-[10px] text-muted-foreground leading-relaxed">
                          Upload a photo of your handwritten signature, a scan,
                          or a transparent PNG. The image will be
                          cryptographically bound to this document.
                        </p>
                        {/* Hidden file input */}
                        <input
                          ref={uploadInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          class="hidden"
                          onChange={handleSignatureUpload}
                        />
                        {signatureData
                          ? (
                            <div class="relative w-full h-40 bg-foreground/5 border border-emerald-500/30 rounded-xl overflow-hidden flex items-center justify-center">
                              <img
                                src={signatureData}
                                alt="Uploaded signature"
                                class="max-h-36 max-w-full object-contain"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setSignatureData(null);
                                  if (uploadInputRef.current) {
                                    uploadInputRef.current.value = "";
                                  }
                                }}
                                class="absolute top-2 right-2 w-6 h-6 bg-rose-500 text-white rounded-full text-xs font-bold flex items-center justify-center hover:bg-rose-600 transition-colors"
                                title="Remove"
                              >
                                ✕
                              </button>
                              <span class="absolute bottom-2 left-3 text-[10px] text-emerald-400 uppercase tracking-widest font-bold">
                                ✓ Signature Loaded
                              </span>
                            </div>
                          )
                          : (
                            <button
                              type="button"
                              onClick={() => uploadInputRef.current?.click()}
                              class="w-full h-40 bg-foreground/5 border-2 border-dashed border-border/20 rounded-xl flex flex-col items-center justify-center gap-3 hover:border-primary/50 hover:bg-foreground/10 transition-all cursor-pointer"
                            >
                              <span class="text-3xl">📷</span>
                              <div class="text-center">
                                <p class="text-sm font-semibold text-foreground">
                                  Click to upload signature image
                                </p>
                                <p class="text-[10px] text-muted-foreground mt-1">
                                  PNG, JPG, WEBP · Max 5MB
                                </p>
                              </div>
                            </button>
                          )}
                      </div>
                    )}
                  </div>

                  <div class="flex gap-3 pt-2 border-t border-border/5 mt-6">
                    <button
                      type="button"
                      onClick={executeSignClause}
                      disabled={isSigning ||
                        (signatureMethod === "draw" && !signatureData) ||
                        (signatureMethod === "upload" && !signatureData) ||
                        (signatureMethod === "type" && signerName.length < 2)}
                      class="flex-1 inline-flex items-center justify-center py-3 rounded-xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-widest transition-colors hover:bg-primary/90 disabled:opacity-50"
                    >
                      {isSigning ? "Anchoring..." : "Apply E-Signature"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSigningField(null)}
                      class="px-4 py-3 rounded-xl border border-border/10 text-muted-foreground text-xs font-bold uppercase hover:bg-foreground/5 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {verificationModalOpen && (
              <div class="backdrop-blur-xl rounded-2xl p-6 border border-border/40 shadow-2xl space-y-5 animate-slide-up bg-background/40 backdrop-blur-xl">
                <div>
                  <h4 class="font-black font-serif text-xl uppercase">
                    Confirm Party Identity
                  </h4>
                  <p class="text-xs text-muted-foreground leading-relaxed mt-1">
                    Select a verification method to confirm this party's
                    identity before signing.
                  </p>
                </div>

                {/* Method selector */}
                <div class="grid grid-cols-3 gap-2 border border-border/30 rounded-xl p-1 bg-background/20">
                  {(["otp", "smile_id", "kra_pin"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setVerificationMessage(null)}
                      data-method={m}
                      class="py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all text-muted-foreground hover:text-foreground hover:bg-foreground/5"
                    >
                      {m === "otp"
                        ? "📱 OTP"
                        : m === "smile_id"
                        ? "🪪 Smile ID"
                        : "🧾 KRA PIN"}
                    </button>
                  ))}
                </div>

                <div class="space-y-4">
                  {/* OTP fields — shown by default */}
                  <div>
                    <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                      OTP Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={verificationOtp}
                      onInput={(e) =>
                        setVerificationOtp(
                          (e.target as HTMLInputElement).value,
                        )}
                      placeholder="6-digit code"
                      class="w-full px-4 py-3 border-2 border-border focus:border-foreground focus:outline-none transition-colors font-mono text-lg tracking-[0.4em]"
                    />
                    <p class="text-[9px] text-muted-foreground mt-1">
                      Enter the OTP sent to the party's registered phone.
                    </p>
                  </div>

                  <div class="border-t border-border/20 pt-4">
                    <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
                      Or verify via Document Identity
                    </p>
                    <div class="grid gap-3">
                      <div>
                        <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                          National ID / Passport No. (Smile ID)
                        </label>
                        <input
                          type="text"
                          id="verify-id-number"
                          placeholder="e.g. 12345678 or A1234567"
                          class="w-full px-4 py-3 border border-border/40 rounded-xl bg-background/30 text-foreground text-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div class="grid grid-cols-2 gap-3">
                        <div>
                          <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                            ID Type
                          </label>
                          <select
                            id="verify-id-type"
                            class="w-full px-3 py-3 border border-border/40 rounded-xl bg-background/30 text-foreground text-sm focus:border-primary focus:outline-none appearance-none"
                          >
                            <option value="NATIONAL_ID">National ID</option>
                            <option value="PASSPORT">Passport</option>
                            <option value="DRIVERS_LICENSE">
                              Driver's Licence
                            </option>
                            <option value="VOTER_ID">Voter ID</option>
                          </select>
                        </div>
                        <div>
                          <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                            KRA PIN
                          </label>
                          <input
                            type="text"
                            id="verify-kra-pin"
                            placeholder="A000000T"
                            class="w-full px-3 py-3 border border-border/40 rounded-xl bg-background/30 text-foreground text-sm focus:border-primary focus:outline-none font-mono uppercase"
                          />
                        </div>
                      </div>
                      <div>
                        <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                          Full Name (for Smile ID)
                        </label>
                        <input
                          type="text"
                          id="verify-full-name"
                          placeholder="As on the ID document"
                          class="w-full px-4 py-3 border border-border/40 rounded-xl bg-background/30 text-foreground text-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {verificationMessage && (
                    <div
                      class={`text-sm px-4 py-3 rounded-xl border ${
                        verificationMessage.includes("success") ||
                          verificationMessage.includes("verified")
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "bg-amber-950/20 border-amber-500/30 text-amber-300"
                      }`}
                    >
                      {verificationMessage}
                    </div>
                  )}

                  <div class="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={submitVerificationOtp}
                      class="flex-1 btn text-xs py-3 border-foreground bg-foreground text-background"
                    >
                      Submit OTP
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const idNumber = (document.getElementById(
                          "verify-id-number",
                        ) as HTMLInputElement)?.value?.trim();
                        const idType = (document.getElementById(
                          "verify-id-type",
                        ) as HTMLSelectElement)?.value || "NATIONAL_ID";
                        const kraPin = (document.getElementById(
                          "verify-kra-pin",
                        ) as HTMLInputElement)?.value?.trim();
                        const fullName = (document.getElementById(
                          "verify-full-name",
                        ) as HTMLInputElement)?.value?.trim();

                        const adapter = kraPin ? "kra_pin" : "smile_id";
                        const payload: Record<string, string> = {
                          verification_id: verificationId ?? "",
                        };
                        if (adapter === "smile_id") {
                          payload.id_number = idNumber;
                          payload.id_type = idType;
                          payload.full_name = fullName ?? "";
                        } else payload.kra_pin = kraPin;

                        try {
                          setVerificationMessage(
                            "Verifying with identity registry...",
                          );
                          const res = await fetch("/api/identity/verify", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(payload),
                          });
                          const body = await res.json().catch(() => ({}));
                          if (body.status === "verified") {
                            setVerificationMessage(
                              "✅ Identity verified successfully.",
                            );
                            setPartyVerificationStatuses((prev) => ({
                              ...prev,
                              [String(verificationPartyId)]: "verified",
                            }));
                            setTimeout(() => {
                              setVerificationModalOpen(false);
                              setVerificationMessage(null);
                            }, 1600);
                            await refreshMOUState();
                          } else {
                            setVerificationMessage(
                              "❌ " +
                                (body.message ||
                                  "Verification failed. Check details and retry."),
                            );
                          }
                        } catch (err) {
                          setVerificationMessage(
                            "❌ " + (err instanceof Error
                              ? err.message
                              : "Network error"),
                          );
                        }
                      }}
                      class="flex-1 btn-outline text-xs py-3 border-primary text-primary"
                    >
                      🪪 Verify via Document
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVerificationModalOpen(false);
                        setVerificationOtp("");
                        setVerificationMessage(null);
                      }}
                      class="px-4 py-3 rounded-xl border border-border/10 text-muted-foreground text-xs font-bold uppercase hover:bg-foreground/5 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            <InviteModal
              isOpen={inviteModalOpen}
              onClose={() => setInviteModalOpen(false)}
              mouId={mouId}
              mouTitle={mouTitle}
              mouStatus={initialStatus}
              // @ts-ignore: mock
              parties={partyOptions as unknown[]}
            />

            {addPartyModalOpen && (
              <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
                <div class="backdrop-blur-xl rounded-[2rem] border border-border/30 shadow-2xl w-full max-w-md p-8 space-y-6 animate-fade-in">
                  <div class="flex items-center justify-between">
                    <div>
                      <h2 class="text-2xl font-serif font-black text-foreground">
                        {initialStatus === "Draft"
                          ? "Add Party"
                          : "Propose Adding Party"}
                      </h2>
                      <p class="text-sm text-muted-foreground mt-1">
                        {initialStatus === "Draft"
                          ? "Add a party to this draft agreement."
                          : "This will create an amendment requiring approval from all parties."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAddPartyModalOpen(false)}
                      class="w-9 h-9 rounded-full border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-border transition-colors"
                    >
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>

                  <div class="space-y-4">
                    <div>
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Party Name *
                      </label>
                      <input
                        type="text"
                        value={addPartyName}
                        onChange={(e) =>
                          setAddPartyName((e.target as HTMLInputElement).value)}
                        placeholder="e.g. Ministry of Education"
                        class="w-full px-4 py-3 bg-background/40 border border-border/30 rounded-xl focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-sm"
                      />
                    </div>

                    <div>
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Role
                      </label>
                      <select
                        value={addPartyRole}
                        onChange={(e) =>
                          setAddPartyRole(
                            (e.target as HTMLSelectElement).value,
                          )}
                        class="w-full px-4 py-3 bg-background/40 border border-border/30 rounded-xl focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-sm"
                      >
                        <option value="Participant">Participant</option>
                        <option value="Approver">Approver</option>
                        <option value="Reviewer">Reviewer</option>
                      </select>
                    </div>

                    {initialStatus !== "Draft" && (
                      <div>
                        <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                          Reason for Adding *
                        </label>
                        <textarea
                          value={addPartyReason}
                          onChange={(e) =>
                            setAddPartyReason(
                              (e.target as HTMLTextAreaElement).value,
                            )}
                          placeholder="Explain why this party needs to be added..."
                          rows={3}
                          class="w-full px-4 py-3 bg-background/40 border border-border/30 rounded-xl focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-sm resize-none"
                        />
                      </div>
                    )}
                  </div>

                  {addPartyError && (
                    <div class="p-3 bg-red-950/20 text-red-400 border border-red-500/30 rounded-xl text-xs font-bold">
                      {addPartyError}
                    </div>
                  )}

                  <div class="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setAddPartyModalOpen(false)}
                      class="flex-1 px-6 py-3 rounded-xl border border-border/30 text-muted-foreground hover:text-foreground hover:border-border transition-colors text-sm font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddParty}
                      disabled={addPartyLoading}
                      class="flex-1 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
                    >
                      {addPartyLoading
                        ? "Adding..."
                        : initialStatus === "Draft"
                        ? "Add Party"
                        : "Propose Amendment"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showWelcome && welcomeData && (
              <>
                <div class="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] animate-fade-in" />
                <div class="fixed inset-0 z-[60] flex items-center justify-center p-4">
                  <div class="w-full max-w-md bg-background/80 backdrop-blur-2xl border border-border/20 rounded-3xl shadow-2xl p-8 text-center animate-slide-up flex flex-col items-center">
                    <div class="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center text-3xl mb-6 shadow-inner shadow-emerald-500/20">
                      🎉
                    </div>
                    <h2 class="text-2xl font-bold tracking-tight mb-2">
                      You've been invited
                    </h2>
                    <p class="text-sm text-muted-foreground mb-6 leading-relaxed">
                      <strong class="text-foreground">
                        {welcomeData.inviting_org}
                      </strong>{" "}
                      has invited you to review and sign an agreement.
                    </p>

                    <div class="w-full bg-background/50 border border-border/10 rounded-2xl p-5 mb-8 text-left space-y-3">
                      <div>
                        <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
                          Agreement
                        </span>
                        <div class="font-medium text-sm leading-snug">
                          "{welcomeData.mou_title}"
                        </div>
                        <div class="text-[11px] text-muted-foreground mt-0.5">
                          REF: {mouId}
                        </div>
                      </div>
                      <div class="pt-3 border-t border-border/10">
                        <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
                          Your Role
                        </span>
                        <div class="font-medium text-sm">
                          {welcomeData.role}{" "}
                          <span class="text-muted-foreground font-normal">
                            as
                          </span>{" "}
                          {welcomeData.party_name}
                        </div>
                      </div>
                    </div>

                    <div class="w-full flex flex-col gap-3">
                      <button
                        type="button"
                        onClick={() => setShowWelcome(false)}
                        class="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all text-sm"
                      >
                        Accept & Review Agreement →
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowWelcome(false)}
                        class="w-full py-3 rounded-xl border border-border/10 text-muted-foreground text-sm font-bold hover:bg-foreground/5 transition-colors"
                      >
                        I'll do this later
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {paymentModalOpen && (
              <div class="backdrop-blur-xl rounded-2xl p-6 border border-amber-500/40 shadow-[0_8px_30px_rgb(245,158,11,0.2)] space-y-4 animate-slide-up bg-amber-500/10 backdrop-blur-xl">
                <h4 class="font-black font-serif text-xl uppercase">
                  💳 Finalize with Tokens
                </h4>
                <p class="text-xs text-muted-foreground leading-relaxed">
                  Unlock finalization and sealing. This action deducts tokens
                  from your organization's wallet. (1 Token = 100 KES).
                </p>
                <div class="space-y-4">
                  <div>
                    <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                      Select Paying Party
                    </label>
                    <select
                      class="w-full px-4 py-3 border-2 border-border focus:border-amber-500 focus:outline-none transition-colors text-sm"
                      value={paymentPartyId}
                      onChange={(e) => setPaymentPartyId(e.currentTarget.value)}
                    >
                      <option value="0">-- Select Party --</option>
                      {partyOptions.map((party) => (
                        <option key={party.party_id} value={party.party_id}>
                          {party.name} ({party.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                      Confirmation Number
                    </label>
                    <input
                      type="text"
                      value={paymentPhoneNumber}
                      onInput={(e) =>
                        setPaymentPhoneNumber(
                          (e.target as HTMLInputElement).value,
                        )}
                      placeholder="e.g. 0712345678"
                      class="w-full px-4 py-3 border-2 border-border focus:border-amber-500 focus:outline-none transition-colors"
                    />
                    <p class="text-[9px] text-muted-foreground mt-1">
                      For record keeping only.
                    </p>
                  </div>
                  <div>
                    <label class="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
                      Amount (KES)
                    </label>
                    <input
                      type="number"
                      value={paymentAmount}
                      onInput={(e) =>
                        setPaymentAmount(
                          Number((e.target as HTMLInputElement).value),
                        )}
                      class="w-full px-4 py-3 border-2 border-border focus:border-amber-500 focus:outline-none transition-colors"
                    />
                    <p class="text-[9px] text-amber-500 mt-1 font-bold">
                      Requires {Math.ceil(paymentAmount / 100)} Token(s)
                    </p>
                  </div>
                  {paymentStatusText && (
                    <div class="text-sm text-amber-500 font-semibold">
                      {paymentStatusText}
                    </div>
                  )}
                  <div class="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={sendPayment}
                      disabled={isSendingPayment}
                      class="btn text-xs px-6 py-3 border-amber-600 bg-amber-600 text-white disabled:opacity-50"
                    >
                      {isSendingPayment ? "Deducting..." : "Pay with Tokens"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentModalOpen(false)}
                      class="btn-outline text-xs px-4 py-3"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Final Seal execution console */}
            <div class="pt-6 border-t-2 border-border flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p class="text-sm font-bold uppercase tracking-widest">
                  Execution Readiness
                </p>
                <p class="text-xs font-semibold text-foreground mt-1">
                  {activePartySummary
                    ? `${activePartySummary.signedClauses}/${totalBindingClauses} binding clauses signed by ${activePartySummary.party.name}.`
                    : "No signature progress recorded for the selected party yet."}
                </p>
                <p class="text-xs text-muted-foreground mt-1">
                  {readinessMessage}
                </p>
                {paymentBlocked && (
                  <div class="mt-3 rounded-2xl border border-rose-500/20 bg-rose-500/5 p-3 text-xs text-rose-500">
                    Payment is required before finalizing this MOU. Please
                    complete the M-Pesa transaction using the Pay Now button.
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={executeFinalSealing}
                disabled={!readyToFinalize || paymentBlocked || isSealing ||
                  status === "Draft" || status === "Terminated" ||
                  status === "Expired"}
                class={`btn text-sm px-10 py-5 ${
                  !readyToFinalize || paymentBlocked || isSealing ||
                    status === "Draft" || status === "Terminated" ||
                    status === "Expired"
                    ? "opacity-50 pointer-events-none cursor-not-allowed"
                    : "bg-foreground text-background border-foreground shadow-[6px_6px_0px_0px_currentColor]"
                }`}
                title={status === "Draft"
                  ? "Complete signing and approval before finalizing."
                  : status === "Terminated" || status === "Expired"
                  ? "This agreement is no longer active."
                  : !readyToFinalize
                  ? "Complete all binding clause signatures before finalization can proceed."
                  : paymentBlocked
                  ? "Payment is required before finalization can proceed."
                  : "Finalize the MOU and create a cryptographic audit seal."}
              >
                {isSealing
                  ? "Generating Seal..."
                  : bindingFields.length === 0
                  ? "Finalize Agreement"
                  : "🔒 Cryptographic Finalization"}
              </button>
            </div>

            {/* === PDF Downloader with e-Stamp Watermark === */}
            {status === "Active" && (
              <div class="mt-4 rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                <p class="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-3">
                  🔐 MOU Cryptographically Sealed — Download e-Stamped PDF
                </p>
                <MOUDownloader
                  mouId={mouId}
                  pqcHash={pqcHash}
                  blockchainTxHash={txHash}
                  signedParties={signedParties}
                />
              </div>
            )}

            {pendingFinalizePartiesToShow.length > 0 && (
              <div class="mt-4 rounded-3xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
                <p class="font-semibold uppercase tracking-widest text-amber-500 mb-2">
                  Finalization blocked by pending parties
                </p>
                <p class="text-xs text-muted-foreground mb-3">
                  The following assigned parties still require clause signatures
                  before finalization can complete.
                </p>
                <ul class="space-y-4">
                  {pendingFinalizePartiesToShow.map((party) => (
                    <li
                      key={`${party.party_id}-${party.name}`}
                      class="rounded-2xl border border-amber-500/20 bg-foreground/5 p-3"
                    >
                      <div class="flex items-center justify-between gap-3">
                        <div>
                          <p class="font-semibold">{party.name}</p>
                          <p class="text-[11px] text-muted-foreground">
                            {party.role}
                          </p>
                          {/* Verification + Approval Badges in finalization section */}
                          <div class="flex flex-wrap gap-1.5 mt-1.5">
                            {(() => {
                              const vStatus = partyVerificationStatuses[
                                String(party.party_id)
                              ] ||
                                "unverified";
                              const isVerified = vStatus === "verified";
                              return (
                                <span
                                  class={`inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-full ${
                                    isVerified
                                      ? "bg-emerald-500/15 text-emerald-400"
                                      : "bg-rose-500/15 text-rose-400"
                                  }`}
                                >
                                  {isVerified ? "✓" : "✗"} ID{" "}
                                  {isVerified ? "Verified" : "Unverified"}
                                </span>
                              );
                            })()}
                            {(() => {
                              const aInfo =
                                partyApprovalStatuses[String(party.party_id)];
                              if (
                                !aInfo || aInfo.approval_role === "Participant"
                              ) {
                                return null;
                              }
                              const isApproved =
                                aInfo.approval_status === "Approved";
                              const isRejected =
                                aInfo.approval_status === "Rejected";
                              return (
                                <span
                                  class={`inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-full ${
                                    isApproved
                                      ? "bg-emerald-500/15 text-emerald-400"
                                      : isRejected
                                      ? "bg-rose-500/15 text-rose-400"
                                      : "bg-amber-500/15 text-amber-400"
                                  }`}
                                >
                                  {isApproved ? "✓" : isRejected ? "✗" : "⏳"}
                                  {" "}
                                  {aInfo.approval_role} {isApproved
                                    ? "Approved"
                                    : isRejected
                                    ? "Rejected"
                                    : "Pending"}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                        <span class="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-amber-500 text-background">
                          Pending
                        </span>
                      </div>
                      {party.missing_clauses?.length
                        ? (
                          <div class="mt-3 text-[11px] text-muted-foreground">
                            <p class="font-semibold uppercase tracking-widest mb-1">
                              Missing clauses
                            </p>
                            <ul class="list-disc list-inside space-y-1">
                              {party.missing_clauses.map((clause) => (
                                <li key={`${party.party_id}-${clause}`}>
                                  {getFieldLabel(clause)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )
                        : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

      {/* 2. Cryptographic Audit Log / Ledger Details */}
      <div id="audit-log" class="scroll-mt-32"></div>
      <section class="backdrop-blur-xl rounded-[2rem] p-8 border border-border/40 shadow-2xl relative overflow-hidden group space-y-6 bg-background/40 backdrop-blur-xl">
        <div class="border-b-2 border-foreground pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 class="text-3xl font-black font-serif uppercase tracking-tight">
              Cryptographic Audit Ledger
            </h3>
            <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground mt-1">
              Immutable Timeline of Signatures & Approvals
            </p>
          </div>

          {/* Post-Signature Actions */}
          {status === "Active" && (
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIsAmendmentModalOpen(true)}
                class="px-4 py-2 text-xs font-bold bg-foreground/10 hover:bg-foreground/20 text-foreground rounded transition-colors uppercase tracking-wider"
              >
                ✏️ Propose Amendment
              </button>
              <button
                type="button"
                onClick={() => setIsRemindersOpen(true)}
                class="px-4 py-2 text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 rounded transition-colors uppercase tracking-wider"
              >
                🔔 Reminders
              </button>
              <button
                type="button"
                onClick={() => setIsBreachModalOpen(true)}
                class="px-4 py-2 text-xs font-bold bg-red-600/20 hover:bg-red-600/40 text-red-500 border border-red-500/50 rounded transition-colors uppercase tracking-wider"
              >
                ⚠️ Report Breach
              </button>
            </div>
          )}
        </div>
        <p class="text-sm font-medium text-foreground/80 leading-relaxed">
          Tamper-proof history of agreement transactions verified via ML-DSA-65
          signature chain.
        </p>

        {auditLogs.length === 0
          ? (
            <p class="text-xs text-muted-foreground italic">
              Zero logs logged in this protocol ledger.
            </p>
          )
          : (
            <div class="relative pl-6 space-y-8 before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border/50 before:to-transparent">
              {auditLogs.map((log, _index) => {
                const pqcSeal = log.new_values?.seal as PqcSeal | undefined;
                const hasPqc = Boolean(pqcSeal);
                return (
                  <div
                    key={log.audit_id}
                    class={`relative p-6 rounded-[2rem] border bg-background/50 backdrop-blur-md shadow-xl transition-all duration-300 hover:shadow-primary/5 hover:-translate-y-1 space-y-4 ${
                      log.action === "FINALIZE"
                        ? "border-primary/50 shadow-[0_0_20px_rgba(var(--primary),0.2)]"
                        : "border-border/40"
                    }`}
                  >
                    {/* Timeline Node */}
                    <div
                      class={`absolute top-1/2 -left-6 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-4 border-background shadow-[0_0_10px_rgba(0,0,0,0.5)] ${
                        log.action === "FINALIZE"
                          ? "bg-primary"
                          : "bg-muted-foreground/50"
                      }`}
                    />
                    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                      <div class="flex items-center gap-3">
                        <span
                          class={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border ${
                            log.action === "FINALIZE"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {log.action === "FINALIZE"
                            ? "Finalized"
                            : log.action === "SIGN_CLAUSE"
                            ? "Signed"
                            : log.action === "UPDATE_STATUS"
                            ? "Status Update"
                            : log.action}
                        </span>
                        <span class="text-sm font-semibold text-foreground">
                          {(() => {
                            const actor =
                              (log.new_values?.signer_name as string) ||
                              "A party";
                            const clause = log.new_values?.clause
                              ? String(log.new_values.clause).replace(/_/g, " ")
                              : "";
                            if (log.action === "FINALIZE") {
                              return `Agreement was finalized and sealed`;
                            }
                            if (log.action === "SIGN_CLAUSE") {
                              return `${actor} signed the ${clause} clause`;
                            }
                            if (log.action === "UPDATE_STATUS") {
                              return `Agreement status updated to ${
                                log.new_values?.status || ""
                              }`;
                            }
                            return `Performed ${log.action}`;
                          })()}
                        </span>
                        <span class="text-[10px] font-mono font-bold text-muted-foreground border-l border-border pl-3">
                          {new Date(String(log.created_at)).toLocaleString()}
                        </span>
                      </div>

                      {hasPqc
                        ? (
                          <span class="text-[9px] font-black uppercase tracking-widest text-primary bg-primary/10 px-2 py-0.5 border border-primary/20">
                            VERIFIED: ML-DSA-65 SEALED
                          </span>
                        )
                        : log.action === "FINALIZE" && txHash
                        ? (
                          <span class="text-[9px] font-black uppercase tracking-widest text-teal-400 bg-teal-900/20 px-2 py-0.5 border border-teal-500/30 shadow-[0_0_10px_rgba(20,184,166,0.2)]">
                            POLYGON ANCHORED
                          </span>
                        )
                        : null}
                    </div>

                    {log.payload_hash && (
                      <div class="space-y-3">
                        <div>
                          <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground block mb-1">
                            Payload SHA-256 Hash
                          </span>
                          <div class="font-mono text-xs font-bold bg-muted p-3 border border-border break-all select-all">
                            {log.payload_hash}
                          </div>
                        </div>
                        {log.action === "FINALIZE" && txHash && (
                          <div>
                            <span class="text-[9px] font-black uppercase tracking-widest text-muted-foreground block mb-1">
                              Blockchain Transaction Hash
                            </span>
                            <div class="font-mono text-xs font-bold bg-teal-950/20 text-teal-400 p-3 border border-teal-500/30 break-all select-all">
                              {txHash}
                            </div>

                            <div class="mt-4 pt-4 border-t border-border">
                              <div class="flex flex-wrap gap-3">
                                <button
                                  type="button"
                                  onClick={verifyOnChain}
                                  disabled={isVerifyingChain}
                                  class="btn text-xs px-6 bg-teal-600 hover:bg-teal-700 border-teal-500 text-white disabled:opacity-50"
                                >
                                  {isVerifyingChain
                                    ? "Querying Polygon..."
                                    : "Verify Cryptographic Integrity"}
                                </button>
                                <button
                                  type="button"
                                  onClick={exportToPDF}
                                  disabled={isExportingPDF}
                                  class="btn text-xs px-6 bg-amber-600 hover:bg-amber-700 border-amber-500 text-white disabled:opacity-50"
                                >
                                  {isExportingPDF
                                    ? "Generating PDF..."
                                    : "⬇ Export Sealed PDF"}
                                </button>
                              </div>

                              {verificationResult && (
                                <div
                                  class={`mt-3 p-4 border rounded-xl text-xs font-bold leading-relaxed ${
                                    verificationResult.is_hash_matched
                                      ? "bg-primary/10 border-primary/30 text-primary"
                                      : "bg-rose-950/20 border-rose-500/30 text-rose-400"
                                  }`}
                                >
                                  {verificationResult.message}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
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
      {/* Negotiation Canvas */}
      <NegotiationCanvas
        mouId={mouId}
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        currentPartyId={currentUserPartyId ? String(currentUserPartyId) : null}
        parties={parties.map((p) => ({
          party_id: String(p.party_id),
          name: String(p.name),
          role: String(p.role),
        }))}
        sseEvent={lastChatEvent}
        onUnreadChange={(n) => setChatUnread(n)}
      />

      {/* Post-Signature Modals */}
      <AmendmentModal
        mouId={mouId}
        isOpen={isAmendmentModalOpen}
        onClose={() => setIsAmendmentModalOpen(false)}
      />
      <ReportBreachModal
        mouId={mouId}
        isOpen={isBreachModalOpen}
        onClose={() => setIsBreachModalOpen(false)}
        parties={parties.map((p) => ({
          party_id: String(p.party_id),
          name: String(p.name),
        }))}
      />
      <RemindersManager
        mouId={mouId}
        isOpen={isRemindersOpen}
        onClose={() => setIsRemindersOpen(false)}
      />

      {/* Floating Chat Button */}
      {!isChatOpen && (
        <button
          onClick={() => {
            setIsChatOpen(true);
            setChatUnread(0);
          }}
          type="button"
          class="fixed bottom-6 right-6 z-30 group"
          aria-label="Open Negotiation Chat"
        >
          <div class="relative w-14 h-14 bg-background/60 backdrop-blur-xl border border-border/30 rounded-2xl shadow-2xl shadow-black/20 flex items-center justify-center text-2xl hover:scale-105 hover:shadow-primary/20 transition-all duration-200 active:scale-95">
            💬
            {chatUnread > 0 && (
              <span class="absolute -top-1.5 -right-1.5 w-5 h-5 bg-primary text-primary-foreground text-[10px] font-black rounded-full flex items-center justify-center shadow-lg shadow-primary/40 animate-bounce">
                {chatUnread > 9 ? "9+" : chatUnread}
              </span>
            )}
          </div>
        </button>
      )}
    </div>
  );
}
