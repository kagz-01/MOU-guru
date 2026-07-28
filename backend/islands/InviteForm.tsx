import { useState } from "preact/hooks";

export default function InviteForm() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<
    { text: string; type: "success" | "error" } | null
  >(null);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const res = await fetch("/api/auth/invite", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.error) {
        setMessage({ text: data.error, type: "error" });
      } else {
        setMessage({
          text: data.message || "Invitation sent successfully.",
          type: "success",
        });
        (e.target as HTMLFormElement).reset();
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

  return (
    <form class="space-y-4" onSubmit={handleSubmit}>
      {message && (
        <div
          class={`p-3 text-sm font-bold border-2 ${
            message.type === "success"
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}
        >
          {message.text}
        </div>
      )}
      <div class="space-y-1">
        <label class="text-xs font-black uppercase tracking-widest text-muted-foreground">
          Name
        </label>
        <input
          type="text"
          name="name"
          required
          class="w-full bg-foreground/50 border border-border px-3 py-2 focus:border-primary outline-none"
        />
      </div>
      <div class="space-y-1">
        <label class="text-xs font-black uppercase tracking-widest text-muted-foreground">
          Email
        </label>
        <input
          type="email"
          name="email"
          required
          class="w-full bg-foreground/50 border border-border px-3 py-2 focus:border-primary outline-none"
        />
      </div>
      <div class="space-y-1">
        <label class="text-xs font-black uppercase tracking-widest text-muted-foreground">
          Role
        </label>
        <select
          name="role"
          class="w-full bg-foreground/50 border border-border px-3 py-2 focus:border-primary outline-none"
        >
          <option value="editor">Editor</option>
          <option value="viewer">Viewer</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={loading}
        class="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest py-3 mt-4 hover:bg-transparent hover:border hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send Invitation"}
      </button>
    </form>
  );
}
