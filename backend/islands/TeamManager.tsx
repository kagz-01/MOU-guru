import { useState } from "preact/hooks";

interface TeamMember {
  user_id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface TeamManagerProps {
  members: TeamMember[];
  currentUserId: string;
  isAdmin: boolean;
  onMemberUpdated: () => void;
}

const ROLE_OPTIONS = [
  {
    value: "admin",
    label: "Admin",
    description: "Full access to all settings and team management",
  },
  {
    value: "editor",
    label: "Editor",
    description: "Create, edit, and manage agreements",
  },
  {
    value: "viewer",
    label: "Viewer",
    description: "Read-only access to agreements",
  },
  {
    value: "signatory",
    label: "Signatory",
    description: "Can sign agreements but limited editing",
  },
];

export default function TeamManager(
  { members, currentUserId, isAdmin, onMemberUpdated }: TeamManagerProps,
) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRoleChange = async (userId: string) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/team/${userId}/manage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: editRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update role");
        return;
      }
      setEditingId(null);
      onMemberUpdated();
    } catch {
      setError("Network error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async (userId: string, name: string) => {
    if (
      !confirm(`Deactivate ${name}? They will lose access to the platform.`)
    ) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/team/${userId}/manage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deactivate" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to deactivate user");
        return;
      }
      onMemberUpdated();
    } catch {
      setError("Network error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="flex flex-col space-y-3">
      {error && (
        <div class="col-span-full p-3 bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-xl font-medium">
          {error}
        </div>
      )}

      {members.map((member) => {
        const isEditing = editingId === member.user_id;
        const isSelf = member.user_id === currentUserId;

        return (
          <div
            key={member.user_id}
            class="p-5 rounded-[1.5rem] border border-border/40 bg-background/60 backdrop-blur-xl hover:border-primary/30 hover:shadow-lg transition-all"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <span class="text-sm font-bold text-primary">
                    {member.full_name.split(" ").map((n) => n[0]).join("")
                      .slice(0, 2)}
                  </span>
                </div>
                <div>
                  <h3 class="font-bold text-sm text-foreground flex items-center gap-2">
                    {member.full_name}
                    {isSelf && (
                      <span class="text-[9px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                        You
                      </span>
                    )}
                    {!member.is_active && (
                      <span class="text-[9px] font-bold uppercase tracking-widest text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">
                        Deactivated
                      </span>
                    )}
                  </h3>
                  <p class="text-xs text-muted-foreground">{member.email}</p>
                </div>
              </div>

              {isAdmin && !isSelf && (
                <div class="flex items-center gap-2">
                  {isEditing
                    ? (
                      <>
                        <select
                          value={editRole}
                          onChange={(e) =>
                            setEditRole((e.target as HTMLSelectElement).value)}
                          class="px-3 py-2 bg-background/40 border border-border/40 rounded-lg text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRoleChange(member.user_id)}
                          disabled={isSubmitting}
                          class="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg disabled:opacity-50 transition-colors shadow-md"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          class="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                      </>
                    )
                    : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(member.user_id);
                            setEditRole(member.role);
                          }}
                          class="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground bg-foreground/5 hover:bg-foreground/10 rounded-lg border border-border/20 transition-colors"
                        >
                          Edit Role
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeactivate(member.user_id, member.full_name)}
                          class="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg border border-rose-500/20 transition-colors"
                        >
                          Deactivate
                        </button>
                      </>
                    )}
                </div>
              )}
            </div>

            {/* Role badge and edit description */}
            <div class="mt-3 flex items-center gap-2">
              <span class="px-2 py-1 bg-primary/10 text-primary text-[9px] font-bold uppercase tracking-widest rounded border border-primary/20">
                {member.role}
              </span>
              {isEditing && (
                <span class="text-[10px] text-muted-foreground">
                  {ROLE_OPTIONS.find((r) => r.value === editRole)?.description}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
