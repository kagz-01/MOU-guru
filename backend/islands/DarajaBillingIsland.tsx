import { useState } from "preact/hooks";

export default function DarajaBillingIsland(
  { currentTier, currentBillingModel, tenantId }: {
    currentTier: string;
    currentBillingModel?: string;
    tenantId: string;
  },
) {
  const [billingModel, setBillingModel] = useState(
    currentBillingModel || "free",
  );
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [selectedTier, setSelectedTier] = useState("pro");
  const [message, setMessage] = useState<
    { text: string; type: "success" | "error" } | null
  >(null);

  const handleUpgrade = async (e: Event) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/billing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, tier: selectedTier, tenantId }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setMessage({
          text: data.message ||
            "Please check your phone for the M-Pesa PIN prompt.",
          type: "success",
        });
      } else {
        setMessage({
          text: data.error || "Failed to initiate payment",
          type: "error",
        });
      }
    } catch (_) {
      setMessage({
        text: "An error occurred while connecting to the billing service.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="mt-8">
      <div class="grid md:grid-cols-2 gap-8">
        {/* Pro Tier */}
        <div
          class={`p-8 rounded-[1.5rem] border backdrop-blur-xl transition-all cursor-pointer group ${
            selectedTier === "pro"
              ? "border-primary/40 bg-primary/10 shadow-xl shadow-primary/10"
              : "border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/30"
          }`}
          onClick={() => setSelectedTier("pro")}
        >
          <div class="flex justify-between items-start mb-6">
            <h3 class="text-2xl font-bold tracking-tight">
              Professional
            </h3>
            {currentTier === "pro" && (
              <span class="px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-[10px] font-bold uppercase tracking-widest text-primary">
                Current Plan
              </span>
            )}
          </div>
          <p class="text-3xl md:text-4xl font-black tracking-tight mb-8">
            KES 4,999{" "}
            <span class="text-base font-bold text-muted-foreground uppercase tracking-widest">
              /mo
            </span>
          </p>
          <ul class="text-sm space-y-4 text-muted-foreground">
            <li class="flex items-center gap-3">
              <span class="text-primary">✓</span> Up to 50 Agreements
            </li>
            <li class="flex items-center gap-3">
              <span class="text-primary">✓</span> AI Insights Engine
            </li>
            <li class="flex items-center gap-3">
              <span class="text-primary">✓</span> Email & SMS Reminders
            </li>
          </ul>
        </div>

        {/* Enterprise Tier */}
        <div
          class={`p-8 rounded-[1.5rem] border backdrop-blur-xl transition-all cursor-pointer group ${
            selectedTier === "enterprise"
              ? "border-primary/40 bg-primary/10 shadow-xl shadow-primary/10"
              : "border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/30"
          }`}
          onClick={() => setSelectedTier("enterprise")}
        >
          <div class="flex justify-between items-start mb-6">
            <h3 class="text-2xl font-bold tracking-tight">
              Enterprise
            </h3>
            {currentTier === "enterprise" && (
              <span class="px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-[10px] font-bold uppercase tracking-widest text-primary">
                Current Plan
              </span>
            )}
          </div>
          <p class="text-3xl md:text-4xl font-black tracking-tight mb-8">
            KES 14,999{" "}
            <span class="text-base font-bold opacity-70 uppercase tracking-widest">
              /mo
            </span>
          </p>
          <ul class="text-sm space-y-4 text-muted-foreground">
            <li class="flex items-center gap-3">
              <span class="text-primary">
                ✓
              </span>{" "}
              Unlimited Agreements
            </li>
            <li class="flex items-center gap-3">
              <span class="text-primary">
                ✓
              </span>{" "}
              Smart Semantic Search
            </li>
            <li class="flex items-center gap-3">
              <span class="text-primary">
                ✓
              </span>{" "}
              Priority Support
            </li>
          </ul>
        </div>
      </div>

      <div class="mt-12 border-t border-border/30 pt-8">
        <p class="text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-4">
          Billing model
        </p>
        <div class="flex flex-wrap gap-4 mb-6">
          {[
            { value: "free", label: "Free" },
            { value: "pay_per_document", label: "Pay Per Document" },
            { value: "subscription", label: "Subscription" },
          ].map((model) => (
            <button
              type="button"
              class={`px-5 py-2.5 rounded-full border transition-all text-sm font-medium ${
                billingModel === model.value
                  ? "border-primary/40 bg-primary/10 text-primary shadow-lg shadow-primary/5"
                  : "border-border/40 bg-background/40 hover:bg-background/60"
              }`}
              onClick={() => setBillingModel(model.value)}
            >
              {model.label}
            </button>
          ))}
        </div>
        <div class="mb-8 text-sm text-muted-foreground">
          {billingModel === "pay_per_document"
            ? "Charge a small fee per MOU finalization and download."
            : billingModel === "subscription"
            ? "Charge a monthly subscription instead of pay-per-document."
            : "Free access with limited upgrades and pay-per-document options."}
        </div>
        <button
          type="button"
          onClick={async () => {
            setLoading(true);
            setMessage(null);
            try {
              const res = await fetch("/api/settings/billing", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ billing_model: billingModel }),
              });
              const data = await res.json();
              if (res.ok && data.success) {
                setMessage({
                  text: "Billing settings updated.",
                  type: "success",
                });
              } else {
                setMessage({
                  text: data.error || "Failed to update billing settings.",
                  type: "error",
                });
              }
            } catch (_) {
              setMessage({
                text: "Failed to connect to billing settings.",
                type: "error",
              });
            } finally {
              setLoading(false);
            }
          }}
          class="btn bg-foreground text-background hover:bg-foreground/90 font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg text-sm"
          disabled={loading}
        >
          {loading ? "Saving..." : "Save Billing Model"}
        </button>
      </div>

      {currentTier !== selectedTier && (
        <div class="mt-12 border-t border-border/30 pt-12">
          <h4 class="text-xl font-bold tracking-tight mb-6">
            Secure Upgrade via M-Pesa
          </h4>
          <form
            onSubmit={handleUpgrade}
            class="flex flex-col md:flex-row gap-6"
          >
            <div class="flex-1 group space-y-2">
              <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2 transition-colors">
                M-Pesa Number
              </label>
              <input
                type="text"
                placeholder="e.g. 0712345678"
                required
                class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm"
                value={phone}
                onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
              />
            </div>
            <div class="flex flex-col justify-end">
              <button
                type="submit"
                disabled={loading}
                class="w-full md:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm disabled:opacity-50"
              >
                {loading
                  ? "Processing..."
                  : `Pay KES ${selectedTier === "pro" ? "4,999" : "14,999"}`}
              </button>
            </div>
          </form>
          {message && (
            <div
              class={`mt-8 p-4 rounded-xl text-sm font-medium border backdrop-blur-sm ${
                message.type === "success"
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-400 border-rose-500/20"
              }`}
            >
              {message.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
