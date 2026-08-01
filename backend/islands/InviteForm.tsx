import { useState } from "preact/hooks";

const ROLE_OPTIONS = [
  {
    value: "admin",
    label: "Admin",
    description: "Full access to settings, billing, and team management",
  },
  {
    value: "editor",
    label: "Editor",
    description: "Can create, edit, and manage agreements",
  },
  {
    value: "viewer",
    label: "Viewer",
    description: "Read-only access to agreements",
  },
  {
    value: "signatory",
    label: "Signatory",
    description: "Can sign agreements but has limited editing",
  },
];

export default function InviteForm() {
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState("editor");
  const [inviteChannel, setInviteChannel] = useState("email");
  const [message, setMessage] = useState<
    { text: string; type: "success" | "error" } | null
  >(null);

  const [inviteDetails, setInviteDetails] = useState<
    { email: string; tempPass: string } | null
  >(null);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setInviteDetails(null);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      formData.set("role", selectedRole); // ensure custom role selection is included
      const res = await fetch("/api/auth/invite", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.error) {
        setMessage({ text: data.error, type: "error" });
      } else {
        setMessage({
          text: "User account provisioned successfully.",
          type: "success",
        });

        // Extract the temporary password from the backend response
        const tempPassMatch = data.message?.match(/Temporary password: (.*)$/);
        if (tempPassMatch) {
          setInviteDetails({
            email: formData.get("email") as string,
            tempPass: tempPassMatch[1],
          });
        }

        (e.target as HTMLFormElement).reset();
        setSelectedRole("editor");
      }
    } catch (_) {
      setMessage({
        text: "An error occurred. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyInvite = () => {
    if (!inviteDetails) return;
    const text =
      `You've been invited to MOU Guru!\nLogin: ${inviteDetails.email}\nTemporary Password: ${inviteDetails.tempPass}\n\nPlease log in and change your password.`;
    navigator.clipboard.writeText(text);
    alert("Invite details copied to clipboard!");
  };

  return (
    <form class="space-y-6" onSubmit={handleSubmit}>
      {message && (
        <div
          class={`p-4 rounded-xl text-sm font-medium border ${
            message.type === "success"
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}
        >
          {message.text}
        </div>
      )}

      {inviteDetails && (
        <div class="p-5 rounded-xl border border-primary/30 bg-primary/5 space-y-3 animate-in fade-in zoom-in-95">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-black uppercase tracking-widest text-primary">
              Generated Credentials
            </h3>
            <button
              type="button"
              onClick={copyInvite}
              class="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 bg-primary/20 text-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              Copy to Clipboard
            </button>
          </div>
          <div class="space-y-1">
            <p class="text-xs text-muted-foreground">
              Share these details securely with the new user:
            </p>
            <div class="bg-background/80 p-3 rounded-lg border border-border/50 font-mono text-xs space-y-1">
              <div>
                <span class="text-muted-foreground select-none">Email:</span>
                {" "}
                {inviteDetails.email}
              </div>
              <div>
                <span class="text-muted-foreground select-none">Password:</span>
                {" "}
                <span class="font-bold text-foreground">
                  {inviteDetails.tempPass}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invite Channels */}
      <div class="flex items-center p-1 bg-background/50 border border-border/40 rounded-xl mb-6">
        <button
          type="button"
          onClick={() => setInviteChannel("email")}
          class={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all ${
            inviteChannel === "email"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
          }`}
        >
          Email
        </button>
        <button
          type="button"
          onClick={() => setInviteChannel("whatsapp")}
          class={`flex-1 flex justify-center items-center gap-1.5 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all ${
            inviteChannel === "whatsapp"
              ? "bg-[#25D366] text-white shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
          }`}
        >
          WhatsApp
        </button>
        <button
          type="button"
          onClick={() => setInviteChannel("link")}
          class={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all ${
            inviteChannel === "link"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
          }`}
        >
          Link
        </button>
        <button
          type="button"
          onClick={() => setInviteChannel("slack")}
          class={`flex-1 flex justify-center items-center gap-1.5 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all ${
            inviteChannel === "slack"
              ? "bg-[#4A154B] text-white shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
          }`}
        >
          Slack
        </button>
      </div>

      {inviteChannel === "email" && (
        <div class="space-y-5 animate-in fade-in slide-in-from-bottom-2">
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              required
              placeholder="Jane Doe"
              class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              required
              placeholder="jane@example.com"
              class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
            />
          </div>
        </div>
      )}

      {inviteChannel === "whatsapp" && (
        <div class="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div class="p-4 bg-[#25D366]/10 border border-[#25D366]/20 rounded-xl">
            <h4 class="text-[11px] font-bold uppercase tracking-widest text-[#25D366] mb-1">
              WhatsApp Invite
            </h4>
            <p class="text-xs text-muted-foreground">
              Send an invite with temporary credentials directly to their
              WhatsApp number.
            </p>
          </div>
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
              WhatsApp Number
            </label>
            <input
              type="tel"
              name="name"
              required
              placeholder="+254 712 345 678"
              class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D366]/50 focus:bg-background/80 transition-all backdrop-blur-sm"
            />
          </div>
          <input
            type="hidden"
            name="email"
            value={`wa_${Date.now()}@pending.local`}
          />
        </div>
      )}

      {inviteChannel === "link" && (
        <div class="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div class="p-4 bg-primary/5 border border-primary/20 rounded-xl">
            <h4 class="text-[11px] font-bold uppercase tracking-widest text-primary mb-1">
              Generate Magic Link
            </h4>
            <p class="text-xs text-muted-foreground">
              Creates a single-use secure invite link. Anyone with this link can
              join your workspace with the selected role.
            </p>
          </div>
          <input type="hidden" name="name" value="Invited User" />
          <input
            type="hidden"
            name="email"
            value={`invite_${Date.now()}@pending.local`}
          />
        </div>
      )}

      {inviteChannel === "slack" && (
        <div class="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div class="p-4 bg-[#4A154B]/10 border border-[#4A154B]/20 rounded-xl">
            <h4 class="text-[11px] font-bold uppercase tracking-widest text-[#4A154B] dark:text-[#E01E5A] mb-1">
              Slack Integration
            </h4>
            <p class="text-xs text-muted-foreground">
              Send a direct message via the MOU Guru Slack bot to provision
              access immediately.
            </p>
          </div>
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
              Slack @Username or Channel
            </label>
            <input
              type="text"
              name="name"
              required
              placeholder="@janedoe"
              class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4A154B]/50 focus:bg-background/80 transition-all backdrop-blur-sm"
            />
          </div>
          <input
            type="hidden"
            name="email"
            value={`slack_${Date.now()}@pending.local`}
          />
        </div>
      )}

      <div class="space-y-5 mt-5">
        <div>
          <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-3">
            Role & Access Level
          </label>
          <div class="space-y-2">
            {ROLE_OPTIONS.map((role) => (
              <label
                key={role.value}
                class={`flex items-start p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedRole === role.value
                    ? "bg-primary/10 border-primary/40 shadow-sm"
                    : "bg-background/40 border-border/40 hover:border-primary/20 hover:bg-background/60"
                }`}
                onClick={() => setSelectedRole(role.value)}
              >
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <div
                      class={`w-3 h-3 rounded-full border flex items-center justify-center ${
                        selectedRole === role.value
                          ? "border-primary"
                          : "border-muted-foreground"
                      }`}
                    >
                      {selectedRole === role.value && (
                        <div class="w-1.5 h-1.5 rounded-full bg-primary" />
                      )}
                    </div>
                    <span
                      class={`text-sm font-bold ${
                        selectedRole === role.value
                          ? "text-primary"
                          : "text-foreground"
                      }`}
                    >
                      {role.label}
                    </span>
                  </div>
                  <p class="text-xs text-muted-foreground mt-1 ml-5">
                    {role.description}
                  </p>
                </div>
              </label>
            ))}
          </div>
          <input type="hidden" name="role" value={selectedRole} />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full btn bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm mt-6 disabled:opacity-50"
      >
        {loading ? "Sending Invitation..." : "Send Invitation"}
      </button>
    </form>
  );
}
