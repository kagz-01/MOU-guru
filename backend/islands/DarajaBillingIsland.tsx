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
    <div class="space-y-8">
      <div class="grid md:grid-cols-2 gap-5">
        {/* Pro Tier */}
        <div
          class={`relative p-8 rounded-[2rem] border backdrop-blur-xl transition-all duration-300 cursor-pointer overflow-hidden group ${
            selectedTier === "pro"
              ? "border-primary/50 bg-primary/10 shadow-2xl shadow-primary/10"
              : "border-border/30 bg-background/40 hover:bg-background/60 hover:border-primary/30 hover:-translate-y-0.5"
          }`}
          onClick={() => setSelectedTier("pro")}
        >
          {selectedTier === "pro" && (
            <div class="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-60 pointer-events-none" />
          )}
          <div class="relative z-10">
            <div class="flex justify-between items-start mb-5">
              <div>
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Plan
                </p>
                <h3 class="text-2xl font-black tracking-tight">Professional</h3>
              </div>
              {currentTier === "pro" && (
                <span class="px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-[10px] font-black uppercase tracking-widest text-primary">
                  Active
                </span>
              )}
              {selectedTier === "pro" && currentTier !== "pro" && (
                <span class="px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-[10px] font-black uppercase tracking-widest text-primary">
                  Selected
                </span>
              )}
            </div>
            <p class="text-4xl font-black tracking-tight mb-6">
              KES 4,999{" "}
              <span class="text-sm font-bold text-muted-foreground">/mo</span>
            </p>
            <ul class="space-y-3 text-sm">
              {[
                "Up to 50 Agreements",
                "AI Insights Engine",
                "Email & SMS Reminders",
                "Priority Export",
              ].map((f) => (
                <li
                  key={f}
                  class="flex items-center gap-3 text-muted-foreground"
                >
                  <span class="w-5 h-5 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary text-[10px] font-black shrink-0">
                    ✓
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Enterprise Tier */}
        <div
          class={`relative p-8 rounded-[2rem] border backdrop-blur-xl transition-all duration-300 cursor-pointer overflow-hidden group ${
            selectedTier === "enterprise"
              ? "border-primary/50 bg-primary/10 shadow-2xl shadow-primary/10"
              : "border-border/30 bg-background/40 hover:bg-background/60 hover:border-primary/30 hover:-translate-y-0.5"
          }`}
          onClick={() => setSelectedTier("enterprise")}
        >
          {selectedTier === "enterprise" && (
            <div class="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-60 pointer-events-none" />
          )}
          <div class="relative z-10">
            <div class="flex justify-between items-start mb-5">
              <div>
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                  Plan
                </p>
                <h3 class="text-2xl font-black tracking-tight">Enterprise</h3>
              </div>
              {currentTier === "enterprise" && (
                <span class="px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-[10px] font-black uppercase tracking-widest text-primary">
                  Active
                </span>
              )}
              {selectedTier === "enterprise" && currentTier !== "enterprise" &&
                (
                  <span class="px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-[10px] font-black uppercase tracking-widest text-primary">
                    Selected
                  </span>
                )}
            </div>
            <p class="text-4xl font-black tracking-tight mb-6">
              KES 14,999{" "}
              <span class="text-sm font-bold text-muted-foreground">/mo</span>
            </p>
            <ul class="space-y-3 text-sm">
              {[
                "Unlimited Agreements",
                "Smart Semantic Search",
                "Full AI Suite",
                "Priority Support",
                "Custom Integrations",
              ].map((f) => (
                <li
                  key={f}
                  class="flex items-center gap-3 text-muted-foreground"
                >
                  <span class="w-5 h-5 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary text-[10px] font-black shrink-0">
                    ✓
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Billing Model Switcher */}
      <div class="border-t border-border/20 pt-8">
        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-5">
          Billing Model
        </p>
        <div class="inline-flex flex-wrap gap-2 p-1.5 rounded-[2rem] bg-background/30 backdrop-blur-md border border-border/20 mb-6">
          {[
            { value: "free", label: "Free" },
            { value: "pay_per_document", label: "Pay Per Document" },
            { value: "subscription", label: "Subscription" },
          ].map((model) => (
            <button
              type="button"
              class={`px-5 py-2.5 rounded-[1.5rem] transition-all text-[11px] font-black uppercase tracking-widest ${
                billingModel === model.value
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/60"
              }`}
              onClick={() => setBillingModel(model.value)}
            >
              {model.label}
            </button>
          ))}
        </div>
        <p class="text-sm text-muted-foreground mb-6 max-w-lg">
          {billingModel === "pay_per_document"
            ? "Charge a small fee per MOU finalization and download."
            : billingModel === "subscription"
            ? "Charge a monthly subscription instead of pay-per-document."
            : "Free access with limited upgrades and pay-per-document options."}
        </p>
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
          class="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border/30 bg-background/40 backdrop-blur-md text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/5 transition-all duration-300 disabled:opacity-40"
          disabled={loading}
        >
          {loading ? "Saving..." : "Save Billing Model"}
        </button>
      </div>

      {currentTier !== selectedTier && (
        <div class="border-t border-border/20 pt-8">
          <div class="flex items-center gap-3 mb-6">
            <span class="text-xl">📱</span>
            <h4 class="text-lg font-black tracking-tight">
              Upgrade via M-Pesa
            </h4>
          </div>
          <form
            onSubmit={handleUpgrade}
            class="flex flex-col md:flex-row gap-4"
          >
            <div class="flex-1 space-y-2">
              <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                M-Pesa Number
              </label>
              <input
                type="text"
                placeholder="e.g. 0712345678"
                required
                class="w-full px-5 py-3 bg-background/40 border border-border/30 rounded-full focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all backdrop-blur-sm text-sm"
                value={phone}
                onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
              />
            </div>
            <div class="flex flex-col justify-end">
              <button
                type="submit"
                disabled={loading}
                class="w-full md:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-black px-8 py-3 rounded-full transition-all shadow-lg shadow-primary/20 text-xs uppercase tracking-widest disabled:opacity-50"
              >
                {loading
                  ? "Processing..."
                  : `Pay KES ${selectedTier === "pro" ? "4,999" : "14,999"}`}
              </button>
            </div>
          </form>
          {message && (
            <div
              class={`mt-6 p-5 rounded-[1.5rem] text-sm font-bold border backdrop-blur-sm ${
                message.type === "success"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-400 border-rose-500/20"
              }`}
            >
              {message.type === "success" ? "✅ " : "❌ "}
              {message.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
