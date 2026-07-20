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
          class={`p-8 border-4 transition-all cursor-pointer group ${
            selectedTier === "pro"
              ? "border-primary shadow-[8px_8px_0px_0px_currentColor] shadow-primary bg-primary/5"
              : "border-border hover:border-foreground"
          }`}
          onClick={() => setSelectedTier("pro")}
        >
          <div class="flex justify-between items-start mb-6">
            <h3 class="text-3xl font-serif font-black uppercase tracking-tighter">
              Professional
            </h3>
            {currentTier === "pro" && (
              <span class="px-4 py-2 border-2 border-primary text-[10px] font-black uppercase tracking-widest text-primary">
                Current Plan
              </span>
            )}
          </div>
          <p class="text-4xl font-black mb-8">
            KES 4,999{" "}
            <span class="text-base font-bold text-muted-foreground uppercase tracking-widest">
              /mo
            </span>
          </p>
          <ul class="text-sm font-bold uppercase tracking-widest space-y-4 mb-4">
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
          class={`p-8 border-4 transition-all cursor-pointer group ${
            selectedTier === "enterprise"
              ? "border-foreground shadow-[8px_8px_0px_0px_currentColor] shadow-foreground bg-foreground text-background"
              : "border-border hover:border-foreground"
          }`}
          onClick={() => setSelectedTier("enterprise")}
        >
          <div class="flex justify-between items-start mb-6">
            <h3 class="text-3xl font-serif font-black uppercase tracking-tighter">
              Enterprise
            </h3>
            {currentTier === "enterprise" && (
              <span class="px-4 py-2 border-2 border-background text-[10px] font-black uppercase tracking-widest text-background">
                Current Plan
              </span>
            )}
          </div>
          <p class="text-4xl font-black mb-8">
            KES 14,999{" "}
            <span class="text-base font-bold opacity-70 uppercase tracking-widest">
              /mo
            </span>
          </p>
          <ul class="text-sm font-bold uppercase tracking-widest space-y-4 mb-4">
            <li class="flex items-center gap-3">
              <span
                class={selectedTier === "enterprise"
                  ? "text-primary"
                  : "text-foreground"}
              >
                ✓
              </span>{" "}
              Unlimited Agreements
            </li>
            <li class="flex items-center gap-3">
              <span
                class={selectedTier === "enterprise"
                  ? "text-primary"
                  : "text-foreground"}
              >
                ✓
              </span>{" "}
              Smart Semantic Search
            </li>
            <li class="flex items-center gap-3">
              <span
                class={selectedTier === "enterprise"
                  ? "text-primary"
                  : "text-foreground"}
              >
                ✓
              </span>{" "}
              Priority Support
            </li>
          </ul>
        </div>
      </div>

      <div class="mt-8 border-t-2 border-border pt-8">
        <p class="text-sm uppercase tracking-widest text-muted-foreground mb-3">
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
              class={`px-5 py-3 border-2 uppercase tracking-widest font-black text-xs transition-all ${
                billingModel === model.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-foreground hover:border-foreground"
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
          class="bg-foreground text-background px-8 py-4 uppercase tracking-widest font-black text-xs border-2 border-foreground hover:bg-transparent hover:text-foreground transition-all"
          disabled={loading}
        >
          {loading ? "Saving..." : "Save Billing Model"}
        </button>
      </div>

      {currentTier !== selectedTier && (
        <div class="mt-12 border-t-4 border-foreground pt-12">
          <h4 class="text-2xl font-serif font-black uppercase tracking-tighter mb-8">
            Secure Upgrade via M-Pesa
          </h4>
          <form
            onSubmit={handleUpgrade}
            class="flex flex-col md:flex-row gap-6"
          >
            <div class="flex-1 group space-y-2">
              <label class="block text-xs font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors">
                M-Pesa Number
              </label>
              <input
                type="text"
                placeholder="e.g. 0712345678"
                required
                class="block w-full px-4 py-4 bg-transparent border-4 border-border text-foreground font-bold focus:outline-none focus:border-primary focus:shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] focus:shadow-primary/20 transition-all duration-300"
                value={phone}
                onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
              />
            </div>
            <div class="flex flex-col justify-end">
              <button
                type="submit"
                disabled={loading}
                class="bg-primary text-primary-foreground border-4 border-primary hover:bg-transparent hover:text-primary font-black uppercase tracking-widest px-12 py-4 transition-all duration-300 active:scale-95 shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading
                  ? "Processing..."
                  : `Pay KES ${selectedTier === "pro" ? "4,999" : "14,999"}`}
              </button>
            </div>
          </form>
          {message && (
            <div
              class={`mt-8 p-6 border-4 text-sm font-bold uppercase tracking-widest ${
                message.type === "success"
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500"
                  : "bg-red-500/10 text-red-600 border-red-500"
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

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
