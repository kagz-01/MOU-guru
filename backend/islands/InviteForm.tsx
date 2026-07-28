import { useState } from "preact/hooks";

export default function InviteForm() {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const res = await fetch("/api/auth/invite", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.error) {
        alert("Error: " + data.error);
      } else {
        alert(data.message);
        globalThis.location.reload();
      }
    } catch (_) {
      alert("An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form class="space-y-4" onSubmit={handleSubmit}>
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

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
