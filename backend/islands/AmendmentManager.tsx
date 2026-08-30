import { useState } from "preact/hooks";

interface Amendment {
  amendment_id: string;
  amendment_no: number;
  title: string | null;
  description: string | null;
  status: string;
  proposed_by: string;
  changes_json: Record<string, unknown> | null;
  review_comments?: string | null;
  created_at: string;
}

interface AmendmentManagerProps {
  amendments: Amendment[];
  isAdmin: boolean;
  onAmendmentReviewed: () => void;
  currentUserPartyId?: string;
  mouId?: string;
}

const STATUS_COLORS: Record<
  string,
  { text: string; bg: string; border: string }
> = {
  Proposed: {
    text: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
  Accepted: {
    text: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
  },
  Rejected: {
    text: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
  },
  Draft: {
    text: "text-muted-foreground",
    bg: "bg-foreground/10",
    border: "border-border/20",
  },
};

export default function AmendmentManager(
  { amendments, isAdmin, onAmendmentReviewed, currentUserPartyId, mouId }: AmendmentManagerProps,
) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewAction, setReviewAction] = useState<"Accepted" | "Rejected">(
    "Accepted",
  );
  const [reviewComments, setReviewComments] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [partyVotingId, setPartyVotingId] = useState<string | null>(null);

  const handleReview = async (amendmentId: string) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/amendments/${amendmentId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: reviewAction,
          comments: reviewComments || undefined,
        }),
      });

      if (res.ok) {
        setReviewingId(null);
        setReviewComments("");
        onAmendmentReviewed();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to review amendment");
      }
    } catch {
      alert("Network error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePartyVote = async (amendmentId: string, action: "Accepted" | "Rejected") => {
    if (!currentUserPartyId) return;
    setPartyVotingId(amendmentId);
    try {
      const res = await fetch(`/api/amendments/${amendmentId}/party-approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, party_id: currentUserPartyId }),
      });

      if (res.ok) {
        onAmendmentReviewed();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to vote");
      }
    } catch {
      alert("Network error");
    } finally {
      setPartyVotingId(null);
    }
  };

  const handleWithdraw = async (amendmentId: string) => {
    if (!confirm("Are you sure you want to withdraw this amendment?")) return;
    try {
      const res = await fetch(`/api/amendments/${amendmentId}/withdraw`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });

      if (res.ok) {
        onAmendmentReviewed();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to withdraw amendment");
      }
    } catch {
      alert("Network error");
    }
  };

  if (amendments.length === 0) {
    return (
      <div class="bg-foreground/20 border border-border/5 rounded-xl p-5 text-center">
        <p class="text-sm text-muted-foreground font-medium">
          No amendments proposed yet.
        </p>
      </div>
    );
  }

  return (
    <div class="space-y-3">
      {amendments.map((amend) => {
        const colors = STATUS_COLORS[amend.status] || STATUS_COLORS.Draft;
        const isExpanded = expandedId === amend.amendment_id;
        const isReviewing = reviewingId === amend.amendment_id;

        return (
          <div
            key={amend.amendment_id}
            class="rounded-xl border border-border/10 bg-foreground/40 overflow-hidden"
          >
            {/* Header - always visible */}
            <button
              type="button"
              onClick={() =>
                setExpandedId(isExpanded ? null : amend.amendment_id)}
              class="w-full text-left p-4 hover:bg-foreground/60 transition-colors"
            >
              <div class="flex justify-between items-start">
                <div class="flex items-center gap-3">
                  <span class="text-[10px] font-mono text-muted-foreground">
                    #{amend.amendment_no}
                  </span>
                  <span
                    class={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${colors.text} ${colors.bg} ${colors.border}`}
                  >
                    {amend.status}
                  </span>
                </div>
                <span class="text-[10px] font-mono text-muted-foreground">
                  {new Date(amend.created_at).toLocaleDateString()}
                </span>
              </div>
              <h4 class="font-bold text-sm text-foreground mt-2">
                {amend.title}
              </h4>
              {!isExpanded && (
                <p class="text-xs text-muted-foreground mt-1 line-clamp-1">
                  {amend.description}
                </p>
              )}
            </button>

            {/* Expanded detail */}
            {isExpanded && (
              <div class="px-4 pb-4 space-y-4 border-t border-border/10">
                <div class="pt-3">
                  <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    Description
                  </p>
                  <p class="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">
                    {amend.description}
                  </p>
                </div>

                {amend.changes_json &&
                  Object.keys(amend.changes_json).length > 0 && (
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Proposed Changes
                    </p>
                    <div class="bg-foreground/20 rounded-lg p-3 border border-border/5">
                      <pre class="text-xs text-foreground/70 font-mono overflow-x-auto">
                        {JSON.stringify(amend.changes_json, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}

                {amend.review_comments && (
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Review Comments
                    </p>
                    <p class="text-sm text-foreground/80 italic">
                      {amend.review_comments}
                    </p>
                  </div>
                )}

                {/* Party approval progress for add_party amendments */}
                {amend.changes_json &&
                  (amend.changes_json as Record<string, unknown>).type === "add_party" &&
                  amend.status === "Proposed" && (
                  <div class="pt-3 border-t border-border/10">
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                      Approval Progress
                    </p>
                    {(() => {
                      const changes = amend.changes_json as Record<string, unknown>;
                      const required = (changes.required_approvals as string[]) || [];
                      const approved = (changes.approved_by as string[]) || [];
                      const percentage = required.length > 0 ? Math.round((approved.length / required.length) * 100) : 0;
                      const currentUserVoted = currentUserPartyId ? approved.includes(currentUserPartyId) : false;

                      return (
                        <div class="space-y-3">
                          <div class="flex items-center gap-3">
                            <div class="flex-1 h-2 bg-foreground/10 rounded-full overflow-hidden">
                              <div
                                class={`h-full rounded-full transition-all ${percentage === 100 ? "bg-emerald-500" : "bg-amber-500"}`}
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span class="text-xs font-bold text-foreground">
                              {approved.length}/{required.length}
                            </span>
                          </div>

                          {/* Party voting buttons */}
                          {currentUserPartyId && !currentUserVoted && (
                            <div class="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handlePartyVote(amend.amendment_id, "Accepted")}
                                disabled={partyVotingId === amend.amendment_id}
                                class="flex-1 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                              >
                                {partyVotingId === amend.amendment_id ? "Voting..." : "✓ Approve"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePartyVote(amend.amendment_id, "Rejected")}
                                disabled={partyVotingId === amend.amendment_id}
                                class="flex-1 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-colors disabled:opacity-50"
                              >
                                {partyVotingId === amend.amendment_id ? "Voting..." : "✗ Reject"}
                              </button>
                            </div>
                          )}

                          {currentUserVoted && (
                            <p class="text-xs text-emerald-400 font-bold">
                              ✓ Your party has approved this amendment
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Admin review controls */}
                {isAdmin && amend.status === "Proposed" && (
                  <div class="pt-3 border-t border-border/10">
                    {isReviewing
                      ? (
                        <div class="space-y-3">
                          <div class="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setReviewAction("Accepted")}
                              class={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-lg border transition-colors ${
                                reviewAction === "Accepted"
                                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                                  : "bg-foreground/10 text-muted-foreground border-border/20 hover:bg-foreground/20"
                              }`}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewAction("Rejected")}
                              class={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-lg border transition-colors ${
                                reviewAction === "Rejected"
                                  ? "bg-red-500/20 text-red-400 border-red-500/30"
                                  : "bg-foreground/10 text-muted-foreground border-border/20 hover:bg-foreground/20"
                              }`}
                            >
                              Reject
                            </button>
                          </div>
                          <textarea
                            value={reviewComments}
                            onInput={(e) =>
                              setReviewComments(
                                (e.target as HTMLTextAreaElement).value,
                              )}
                            placeholder="Optional comments..."
                            rows={2}
                            class="w-full bg-foreground/40 border border-border/10 rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 resize-none"
                          />
                          <div class="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setReviewingId(null);
                                setReviewComments("");
                              }}
                              class="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground bg-foreground/5 hover:bg-foreground/10 rounded-lg border border-border/10"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReview(amend.amendment_id)}
                              disabled={isSubmitting}
                              class={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white rounded-lg disabled:opacity-50 ${
                                reviewAction === "Accepted"
                                  ? "bg-emerald-600 hover:bg-emerald-700"
                                  : "bg-red-600 hover:bg-red-700"
                              }`}
                            >
                              {isSubmitting
                                ? "Saving..."
                                : `Confirm ${reviewAction}`}
                            </button>
                          </div>
                        </div>
                      )
                      : (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingId(amend.amendment_id);
                            setReviewAction("Accepted");
                          }}
                          class="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors"
                        >
                          Review Amendment
                        </button>
                      )}
                  </div>
                )}

                {/* Withdraw button for proposer (only on Proposed amendments) */}
                {amend.status === "Proposed" && amend.proposed_by === currentUserPartyId && (
                  <div class="pt-3 border-t border-border/10">
                    <button
                      type="button"
                      onClick={() => handleWithdraw(amend.amendment_id)}
                      class="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg hover:bg-amber-500/20 transition-colors"
                    >
                      ↩️ Withdraw Amendment
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
