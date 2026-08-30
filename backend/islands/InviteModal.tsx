import { useEffect, useRef, useState } from "preact/hooks";
import { Bell, Link, Mail, MessageSquare, Smartphone } from "lucide-preact";

interface Party {
  party_id: number;
  name: string;
  role: string;
}

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  mouId: string;
  mouTitle: string;
  parties: Party[];
  mouStatus?: string;
}

type InviteChannel = "whatsapp" | "sms" | "email" | "in_app" | "copy_link";

interface InviteHistoryEntry {
  invite_id: string;
  channel: InviteChannel;
  recipient: string;
  status: "sent" | "delivered" | "accepted" | "failed" | "expired";
  created_at: string;
}

export default function InviteModal(
  { isOpen, onClose, mouId, mouTitle, parties, mouStatus }: InviteModalProps,
) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [channel, setChannel] = useState<InviteChannel | null>(null);

  // Inputs
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [inAppUser, setInAppUser] = useState<Record<string, unknown> | null>(
    null,
  );
  const [searchResults, setSearchResults] = useState<Record<string, unknown>[]>(
    [],
  );

  // State
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState<
    {
      text: string;
      type: "success" | "error";
    } | null
  >(null);
  const [history, setHistory] = useState<InviteHistoryEntry[]>([]);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Fetch history when party is selected
  useEffect(() => {
    if (selectedParty) {
      fetch(
        `/api/mou/${mouId}/invite-history?party_id=${selectedParty.party_id}`,
      )
        .then((res) => res.json())
        .then((data) => setHistory(data.history || []))
        .catch(console.error);
    }
  }, [selectedParty, mouId]);

  // Search platform users (mocked call)
  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.length < 3) return setSearchResults([]);
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        setSearchResults((await res.json()).users);
      }
    } catch (_) { /* ignore */ }
  };

  const handleSend = async () => {
    setLoading(true);
    setStatusText(null);
    setGeneratedLink(null);
    try {
      const payload: Record<string, unknown> = {
        party_id: selectedParty?.party_id,
        channel,
        message: message || undefined,
      };

      if (channel === "in_app" && inAppUser) {
        payload.invited_user_id = inAppUser.user_id;
      } else if (channel !== "copy_link") {
        payload.recipient = recipient || undefined;
      }

      const res = await fetch(`/api/mou/${mouId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to send invite");

      if (channel === "copy_link") {
        setGeneratedLink(data.invite?.link);
        setStatusText({
          text: "Link generated successfully.",
          type: "success",
        });
      } else {
        const isFallback = data.invite?.delivery_status === "sms" &&
          channel === "whatsapp";
        const msg = isFallback
          ? "WhatsApp failed → SMS sent as fallback."
          : `Invite sent via ${channel}.`;
        setStatusText({ text: msg, type: "success" });
        setTimeout(onClose, 2500);
      }

      // Refresh history
      if (selectedParty) {
        const histRes = await fetch(
          `/api/mou/${mouId}/invite-history?party_id=${selectedParty.party_id}`,
        );
        if (histRes.ok) {
          const d = await histRes.json();
          setHistory(d.history || []);
        }
      }
    } catch (err: unknown) {
      setStatusText({ text: (err as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        class="fixed inset-0 bg-black/40 backdrop-blur-md z-50 animate-fade-in"
        onClick={onClose}
      />
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div class="w-full max-w-2xl bg-background/60 backdrop-blur-2xl border border-border/20 rounded-3xl shadow-2xl pointer-events-auto flex flex-col max-h-[90vh] animate-slide-up overflow-hidden">
          {/* Header */}
          <div class="px-6 py-5 border-b border-border/10 flex items-center justify-between shrink-0">
            <div>
              <h2 class="text-xl font-bold tracking-tight">
                Invite Counterparty
              </h2>
              <p class="text-xs text-muted-foreground mt-1">Step {step} of 3</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              class="w-8 h-8 flex items-center justify-center rounded-full bg-foreground/5 hover:bg-foreground/10 transition-colors"
            >
              ✕
            </button>
          </div>

          {/* State-aware banner */}
          {mouStatus === "Draft" && (
            <div class="px-6 py-3 bg-amber-500/10 border-b border-amber-500/20">
              <p class="text-xs text-amber-400 font-bold">
                Draft Mode — Party will be added to the draft. No legal commitment until finalized.
              </p>
            </div>
          )}
          {mouStatus === "Active" && (
            <div class="px-6 py-3 bg-emerald-500/10 border-b border-emerald-500/20">
              <p class="text-xs text-emerald-400 font-bold">
                Active Agreement — Adding a party requires an amendment approved by all existing parties.
              </p>
            </div>
          )}
          {(mouStatus === "Completed" || mouStatus === "Terminated") && (
            <div class="px-6 py-3 bg-rose-500/10 border-b border-rose-500/20">
              <p class="text-xs text-rose-400 font-bold">
                {mouStatus === "Completed" ? "Completed" : "Terminated"} — No new parties can be added.
              </p>
            </div>
          )}

          <div class="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Step 1: Select Party */}
            {step === 1 && (
              <div class="space-y-4 animate-fade-in">
                <h3 class="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Select Party
                </h3>
                <div class="grid gap-3">
                  {parties.map((p) => (
                    <button
                      type="button"
                      key={p.party_id}
                      onClick={() => {
                        setSelectedParty(p);
                        setStep(2);
                      }}
                      class="group flex items-center gap-4 p-4 rounded-2xl border border-border/10 bg-background/40 hover:bg-primary/5 hover:border-primary/20 transition-all text-left"
                    >
                      <div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div class="flex-1">
                        <div class="font-bold">{p.name}</div>
                        <div class="text-xs text-muted-foreground">
                          {p.role}
                        </div>
                      </div>
                      <span class="text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Choose Channel */}
            {step === 2 && (
              <div class="space-y-6 animate-fade-in">
                <div class="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    class="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center hover:bg-foreground/10"
                  >
                    ←
                  </button>
                  <h3 class="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Select Channel for {selectedParty?.name}
                  </h3>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: "whatsapp",
                      icon: <Smartphone class="w-5 h-5" />,
                      title: "WhatsApp",
                      desc: "Instant via Meta",
                      color: "text-emerald-500",
                      bg: "bg-emerald-500/10",
                    },
                    {
                      id: "sms",
                      icon: <MessageSquare class="w-5 h-5" />,
                      title: "SMS",
                      desc: "Plain text fallback",
                      color: "text-sky-500",
                      bg: "bg-sky-500/10",
                    },
                    {
                      id: "email",
                      icon: <Mail class="w-5 h-5" />,
                      title: "Email",
                      desc: "Formal invitation",
                      color: "text-indigo-500",
                      bg: "bg-indigo-500/10",
                    },
                    {
                      id: "in_app",
                      icon: <Bell class="w-5 h-5" />,
                      title: "In-App",
                      desc: "Platform notification",
                      color: "text-primary",
                      bg: "bg-primary/10",
                    },
                    {
                      id: "copy_link",
                      icon: <Link class="w-5 h-5" />,
                      title: "Copy Link",
                      desc: "Share manually",
                      color: "text-amber-500",
                      bg: "bg-amber-500/10",
                    },
                  ].map((ch) => (
                    <button
                      type="button"
                      key={ch.id}
                      onClick={() => {
                        setChannel(ch.id as InviteChannel);
                        setStep(3);
                      }}
                      class="flex flex-col gap-2 p-4 rounded-2xl border border-border/10 bg-background/40 hover:bg-foreground/5 transition-all text-left group"
                    >
                      <div
                        class={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${ch.bg}`}
                      >
                        {ch.icon}
                      </div>
                      <div>
                        <div class="font-bold text-sm">{ch.title}</div>
                        <div class="text-[10px] text-muted-foreground">
                          {ch.desc}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* History Section */}
                {history.length > 0 && (
                  <div class="mt-8 border-t border-border/10 pt-6">
                    <h4 class="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
                      Past Invitations
                    </h4>
                    <div class="space-y-2">
                      {history.map((h) => (
                        <div
                          key={h.invite_id}
                          class="flex items-center justify-between p-3 rounded-xl bg-background/20 border border-border/5"
                        >
                          <div class="flex items-center gap-3">
                            <span class="text-sm opacity-80">
                              {h.channel === "whatsapp"
                                ? "📱"
                                : h.channel === "email"
                                ? "✉️"
                                : h.channel === "sms"
                                ? "💬"
                                : "🔗"}
                            </span>
                            <div>
                              <div class="text-xs font-medium">
                                {h.recipient || "Copied Link"}
                              </div>
                              <div class="text-[10px] text-muted-foreground">
                                {new Date(h.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                          <div class="flex items-center gap-2">
                            <span
                              class={`text-[10px] font-bold uppercase px-2 py-1 rounded-md ${
                                h.status === "accepted"
                                  ? "bg-emerald-500/10 text-emerald-500"
                                  : h.status === "delivered"
                                  ? "bg-primary/10 text-primary"
                                  : h.status === "expired"
                                  ? "bg-amber-500/10 text-amber-500"
                                  : h.status === "failed"
                                  ? "bg-rose-500/10 text-rose-500"
                                  : "bg-sky-500/10 text-sky-500"
                              }`}
                            >
                              {h.status}
                            </span>
                            {(h.status === "expired" || h.status === "failed" || h.status === "sent") && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!selectedParty) return;
                                  try {
                                    const res = await fetch(`/api/mou/${mouId}/resend-invite`, {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        party_id: selectedParty.party_id,
                                        channel: h.channel,
                                      }),
                                    });
                                    if (res.ok) {
                                      const data = await res.json();
                                      setStatusText({ text: "Invite resent!", type: "success" });
                                      // Refresh history
                                      const histRes = await fetch(
                                        `/api/mou/${mouId}/invite-history?party_id=${selectedParty.party_id}`,
                                      );
                                      if (histRes.ok) {
                                        const d = await histRes.json();
                                        setHistory(d.history || []);
                                      }
                                    }
                                  } catch (_) { /* ignore */ }
                                }}
                                class="text-[9px] font-bold uppercase px-2 py-1 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                              >
                                Resend
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Preview & Send */}
            {step === 3 && (
              <div class="space-y-6 animate-fade-in">
                <div class="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    class="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center hover:bg-foreground/10"
                  >
                    ←
                  </button>
                  <h3 class="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Preview & Send
                  </h3>
                </div>

                {/* Custom Message */}
                <div class="space-y-2">
                  <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    Custom Message (optional)
                  </label>
                  <textarea
                    value={message}
                    onInput={(e) => setMessage((e.target as HTMLTextAreaElement).value)}
                    placeholder="Add a personal note to the invitation..."
                    rows={3}
                    class="w-full px-4 py-3 bg-background/40 border border-border/20 rounded-xl text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 resize-none"
                  />
                </div>

                {/* Preview Box */}
                <div class="p-5 rounded-2xl border border-border/20 bg-background/60 shadow-inner">
                  {channel === "whatsapp" && (
                    <div class="flex flex-col gap-2">
                      <span class="text-[10px] text-emerald-500 font-bold uppercase flex items-center gap-1">
                        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse">
                        </span>{" "}
                        WhatsApp Template
                      </span>
                      <div class="bg-emerald-950/20 border border-emerald-500/20 p-4 rounded-xl rounded-tl-none">
                        <p class="text-sm mb-2 text-foreground/90">
                          MOU-Guru: You've been invited to review and sign<br />
                          <br />
                          <strong>"{mouTitle}"</strong>
                          <br />
                          <br />Click below to access the secure agreement:
                        </p>
                        <button
                          type="button"
                          class="w-full py-2 bg-emerald-500/10 text-emerald-500 text-xs font-bold rounded-lg border border-emerald-500/20 flex items-center justify-center gap-1"
                        >
                          Review & Sign ↗
                        </button>
                      </div>
                      <p class="text-[9px] text-muted-foreground mt-2">
                        Uses pre-approved template `mou_guru_invite_v1`. Falls
                        back to SMS automatically if delivery fails.
                      </p>
                    </div>
                  )}
                  {channel === "sms" && (
                    <div class="flex flex-col gap-2">
                      <span class="text-[10px] text-sky-500 font-bold uppercase">
                        SMS Preview
                      </span>
                      <div class="bg-sky-950/20 border border-sky-500/20 p-4 rounded-xl rounded-tl-none font-mono text-xs">
                        MOU-Guru: You've been invited to sign
                        "{mouTitle}".<br />Open: https://app.mou.guru/...
                      </div>
                    </div>
                  )}
                  {channel === "email" && (
                    <div class="flex flex-col gap-2">
                      <span class="text-[10px] text-indigo-500 font-bold uppercase">
                        Email Preview
                      </span>
                      <div class="bg-background border border-border/20 p-4 rounded-xl">
                        <div class="font-serif font-black mb-4">MOU-Guru</div>
                        <h3 class="font-bold text-sm mb-2">
                          You have been invited to sign an MOU
                        </h3>
                        <p class="text-xs text-muted-foreground mb-4">
                          MOU Reference: {mouId}
                        </p>
                        <div class="bg-indigo-500 text-white text-xs font-bold py-2 px-4 rounded-lg inline-block">
                          Review & Sign Agreement
                        </div>
                      </div>
                    </div>
                  )}
                  {channel === "in_app" && (
                    <div class="flex flex-col gap-2">
                      <span class="text-[10px] text-primary font-bold uppercase">
                        Notification Preview
                      </span>
                      <div class="bg-foreground/5 border border-border/10 p-3 rounded-xl flex gap-3 items-start">
                        <span class="text-lg">🔔</span>
                        <div>
                          <div class="text-sm font-bold">
                            You've been invited to sign an MOU
                          </div>
                          <div class="text-xs text-muted-foreground">
                            "{mouTitle}"
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {channel === "copy_link" && (
                    <div class="flex flex-col gap-2">
                      <span class="text-[10px] text-amber-500 font-bold uppercase">
                        Generate Link
                      </span>
                      <p class="text-sm text-foreground/80">
                        Generate a unique URL for {selectedParty?.name}{" "}
                        that you can share manually.
                      </p>
                      {generatedLink && (
                        <div class="mt-4 p-4 border border-amber-500/20 bg-amber-500/5 rounded-xl flex items-center justify-between gap-4">
                          <code class="text-xs font-mono text-amber-500 truncate">
                            {generatedLink}
                          </code>
                          <button
                            type="button"
                            onClick={copyToClipboard}
                            class="shrink-0 px-3 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-bold"
                          >
                            {copied ? "Copied!" : "Copy"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Input Fields */}
                {channel === "in_app"
                  ? (
                    <div class="space-y-2">
                      <label class="text-[10px] font-bold uppercase text-muted-foreground">
                        Search User
                      </label>
                      <input
                        type="text"
                        placeholder="Name or email..."
                        value={searchQuery}
                        onInput={(e) =>
                          handleSearch((e.target as HTMLInputElement).value)}
                        class="w-full px-4 py-3 rounded-xl bg-background/50 border border-border/20 text-sm focus:outline-none focus:border-primary"
                      />
                      {searchResults.length > 0 && !inAppUser && (
                        <div class="border border-border/20 rounded-xl overflow-hidden divide-y divide-border/10">
                          {searchResults.map((u) => (
                            <button
                              type="button"
                              key={u.user_id}
                              onClick={() => {
                                setInAppUser(u);
                                setSearchResults([]);
                                setSearchQuery(
                                  (u as { full_name: string }).full_name,
                                );
                              }}
                              class="w-full p-3 text-left hover:bg-foreground/5 flex items-center gap-3"
                            >
                              <div class="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs text-primary font-bold">
                                {(u as { full_name: string }).full_name.charAt(
                                  0,
                                )}
                              </div>
                              <div>
                                <div class="text-sm font-bold">
                                  {(u as { full_name: string }).full_name}
                                </div>
                                <div class="text-[10px] text-muted-foreground">
                                  {(u as { email: string }).email}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                  : channel !== "copy_link"
                  ? (
                    <div class="space-y-2">
                      <label class="text-[10px] font-bold uppercase text-muted-foreground">
                        {channel === "email" ? "Email Address" : "Phone Number"}
                      </label>
                      <input
                        type="text"
                        placeholder={channel === "email"
                          ? "party@example.com"
                          : "+1234567890"}
                        value={recipient}
                        onInput={(e) =>
                          setRecipient((e.target as HTMLInputElement).value)}
                        class="w-full px-4 py-3 rounded-xl bg-background/50 border border-border/20 text-sm focus:outline-none focus:border-primary"
                      />
                      <p class="text-[9px] text-muted-foreground">
                        Leave blank to use the party's default contact.
                      </p>
                    </div>
                  )
                  : null}

                {/* Status Message */}
                {statusText && (
                  <div
                    class={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
                      statusText.type === "success"
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                        : "bg-rose-500/10 border-rose-500/20 text-rose-500"
                    }`}
                  >
                    {statusText.type === "success" ? "✅" : "❌"}{" "}
                    {statusText.text}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Action */}
          {step === 3 && !generatedLink && (
            <div class="p-6 border-t border-border/10 bg-background/40 shrink-0 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                class="px-6 py-3 rounded-xl border border-border/20 text-sm font-bold hover:bg-foreground/5 transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={loading || (channel === "in_app" && !inAppUser)}
                class="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading
                  ? "Processing..."
                  : channel === "copy_link"
                  ? "Generate Link"
                  : `Send via ${channel}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
