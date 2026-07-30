import { useState } from "preact/hooks";

interface AmendmentModalProps {
  mouId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function AmendmentModal(
  { mouId, isOpen, onClose }: AmendmentModalProps,
) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError("Please fill out both title and description.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/mou/${mouId}/amend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          content_changes: { notes: "Draft amendment created." }, // Simplified for MVP
        }),
      });

      if (res.ok) {
        onClose();
        // Option: refresh the page or show success toast
        globalThis.location.reload();
      } else {
        const errText = await res.text();
        setError(`Failed to propose amendment: ${errText}`);
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="fixed inset-0 bg-foreground/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div class="bg-background border border-border/10 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div class="p-6 border-b border-border/10 bg-foreground/20 flex justify-between items-center">
          <div>
            <h3 class="text-xl font-serif font-bold text-foreground">
              Propose Amendment
            </h3>
            <p class="text-sm text-muted-foreground mt-1">
              Draft a formal addendum to this MOU.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            class="text-muted-foreground hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} class="p-6 space-y-4">
          {error && (
            <div class="bg-red-500/10 border border-red-500/50 text-red-500 text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">
              Amendment Title
            </label>
            <input
              type="text"
              value={title}
              onInput={(e) => setTitle((e.target as HTMLInputElement).value)}
              placeholder="e.g., Extension of Term (Addendum 1)"
              class="w-full bg-foreground/40 border border-border/10 rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary transition-colors"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">
              Proposed Changes
            </label>
            <textarea
              value={description}
              onInput={(e) =>
                setDescription((e.target as HTMLTextAreaElement).value)}
              placeholder="Describe exactly what sections are changing and why..."
              rows={5}
              class="w-full bg-foreground/40 border border-border/10 rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary transition-colors resize-none"
              disabled={isSubmitting}
            />
          </div>

          <div class="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              class="px-4 py-2 text-sm text-foreground bg-background/5 hover:bg-background/10 rounded-lg transition-colors border border-border/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              class="px-4 py-2 text-sm text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors shadow-lg shadow-primary/20 disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Submit Proposal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
