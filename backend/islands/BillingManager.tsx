import { useEffect, useRef, useState } from "preact/hooks";

// ─── Types ────────────────────────────────────────────────────────────────────
interface WalletTransaction {
  transaction_id: string;
  type: "deposit" | "deduction";
  amount: number;
  description?: string;
  created_at: string;
}

interface BillingManagerProps {
  currentTier: string;
  currentBillingModel: string;
  tenantId: string;
}

type TabId = "overview" | "wallet" | "invoices" | "billing-info" | "team-usage";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "overview", label: "Overview & Plans", icon: "◈" },
  { id: "wallet", label: "Token Wallet", icon: "⬡" },
  { id: "invoices", label: "Invoices & Receipts", icon: "≡" },
  { id: "billing-info", label: "Billing Info", icon: "◎" },
  { id: "team-usage", label: "Team Usage", icon: "⊞" },
];

const TIER_FEATURES: Record<
  string,
  { features: string[]; price: string; color: string; limit: number | null }
> = {
  free: {
    features: ["3 Agreements", "Basic Templates", "Email Notifications"],
    price: "Free",
    color: "from-amber-500/20 to-amber-500/5",
    limit: 3,
  },
  pro: {
    features: [
      "50 Agreements",
      "AI Insights Engine",
      "Email & SMS Reminders",
      "Priority Export",
    ],
    price: "KES 4,999/mo",
    color: "from-primary/20 to-primary/5",
    limit: 50,
  },
  enterprise: {
    features: [
      "Unlimited Agreements",
      "Smart Semantic Search",
      "Full AI Suite",
      "Priority Support",
      "Custom Integrations",
    ],
    price: "KES 14,999/mo",
    color: "from-emerald-500/20 to-emerald-500/5",
    limit: null,
  },
};

const TOP_UP_PRESETS = [500, 1000, 2500, 5000, 10000];
const TOKEN_PRICING = [
  { action: "AI Synthesis Report", tokens: 50, icon: "🧠" },
  { action: "Risk Assessment Scan", tokens: 30, icon: "⚖️" },
  { action: "PDF Download", tokens: 10, icon: "📄" },
  { action: "Agreement Created", tokens: 5, icon: "✍️" },
  { action: "Semantic Search Query", tokens: 2, icon: "🔍" },
];

const fmt = (n: number) => new Intl.NumberFormat("en-KE").format(n);
const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("en-KE", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// ─── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab(
  { currentTier, currentBillingModel, tenantId }: BillingManagerProps,
) {
  const [billingModel, setBillingModel] = useState(
    currentBillingModel || "free",
  );
  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<
    { text: string; type: "success" | "error" } | null
  >(null);
  const usedAgreements = 12;
  const tierInfo = TIER_FEATURES[currentTier] ?? TIER_FEATURES.free;
  const usagePct = tierInfo.limit
    ? Math.min((usedAgreements / tierInfo.limit) * 100, 100)
    : 100;

  const handleUpgrade = async (e: Event) => {
    e.preventDefault();
    if (!selectedTier || !phone) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/billing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, tier: selectedTier, tenantId }),
      });
      const data = await res.json();
      setMessage({
        text: res.ok
          ? (data.message || "M-Pesa PIN prompt sent to your phone.")
          : (data.error || "Failed to initiate payment"),
        type: res.ok ? "success" : "error",
      });
    } catch {
      setMessage({
        text: "Connection error. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveBillingModel = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings/billing", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billing_model: billingModel }),
      });
      const data = await res.json();
      setMessage({
        text: res.ok
          ? "Billing model updated."
          : (data.error || "Failed to update."),
        type: res.ok ? "success" : "error",
      });
    } catch {
      setMessage({ text: "Connection error.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="space-y-8">
      {/* Usage Card */}
      <div class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl">
        <div class="flex items-center justify-between mb-5">
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
              Current Plan
            </p>
            <h3 class="text-xl font-black tracking-tight">
              {currentTier === "free"
                ? "Free Tier"
                : currentTier === "pro"
                ? "Professional"
                : "Enterprise"}
            </h3>
          </div>
          <div
            class={`px-4 py-2 rounded-full border text-xs font-black uppercase tracking-wider ${
              currentTier === "enterprise"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : currentTier === "pro"
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-amber-500/30 bg-amber-500/10 text-amber-400"
            }`}
          >
            <span class="w-1.5 h-1.5 rounded-full bg-current inline-block mr-2 animate-pulse" />
            {tierInfo.price}
          </div>
        </div>
        <div class="space-y-2">
          <div class="flex justify-between text-xs text-muted-foreground">
            <span>Agreements Used</span>
            <span class="font-bold text-foreground">
              {usedAgreements} / {tierInfo.limit ?? "∞"}
            </span>
          </div>
          <div class="h-2 rounded-full bg-background/60 border border-border/20 overflow-hidden">
            <div
              class={`h-full rounded-full transition-all duration-700 ${
                usagePct > 80 ? "bg-rose-500" : "bg-primary"
              }`}
              style={{ width: `${tierInfo.limit ? usagePct : 100}%` }}
            />
          </div>
          {tierInfo.limit && usedAgreements / tierInfo.limit > 0.8 && (
            <p class="text-[10px] text-rose-400 font-bold">
              ⚠ Approaching limit — consider upgrading
            </p>
          )}
        </div>
      </div>

      {/* Plan Cards */}
      <div>
        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">
          Available Plans
        </p>
        <div class="grid md:grid-cols-3 gap-4">
          {(["free", "pro", "enterprise"] as const).map((tier) => {
            const info = TIER_FEATURES[tier];
            const isActive = currentTier === tier;
            const isSelected = selectedTier === tier;
            return (
              <div
                key={tier}
                onClick={() => !isActive && setSelectedTier(tier)}
                class={`relative p-6 rounded-2xl border backdrop-blur-xl transition-all duration-300 overflow-hidden group ${
                  isActive
                    ? "border-border/40 cursor-default opacity-70"
                    : isSelected
                    ? "border-primary/60 bg-primary/10 shadow-2xl shadow-primary/10 cursor-pointer -translate-y-0.5"
                    : "border-border/30 bg-background/40 hover:bg-background/60 hover:border-primary/30 hover:-translate-y-0.5 cursor-pointer"
                }`}
              >
                <div
                  class={`absolute inset-0 bg-gradient-to-br ${info.color} opacity-40 pointer-events-none`}
                />
                <div class="relative z-10">
                  <div class="flex justify-between items-start mb-4">
                    <h4 class="text-lg font-black capitalize">
                      {tier === "free"
                        ? "Free"
                        : tier === "pro"
                        ? "Professional"
                        : "Enterprise"}
                    </h4>
                    {isActive && (
                      <span class="px-2 py-0.5 rounded-full bg-background/60 border border-border/40 text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                        Active
                      </span>
                    )}
                    {isSelected && !isActive && (
                      <span class="px-2 py-0.5 rounded-full bg-primary/20 border border-primary/30 text-[9px] font-black uppercase tracking-wider text-primary">
                        Selected
                      </span>
                    )}
                  </div>
                  <p class="text-2xl font-black tracking-tight mb-4">
                    {info.price}
                  </p>
                  <ul class="space-y-2">
                    {info.features.map((f) => (
                      <li
                        key={f}
                        class="flex items-center gap-2 text-xs text-muted-foreground"
                      >
                        <span class="text-primary">✓</span> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* M-Pesa Upgrade form */}
      {selectedTier && selectedTier !== currentTier && (
        <div class="p-6 rounded-2xl border border-primary/30 bg-primary/5 backdrop-blur-xl">
          <div class="flex items-center gap-3 mb-5">
            <span class="text-2xl">📱</span>
            <div>
              <h4 class="font-black tracking-tight">Upgrade via M-Pesa</h4>
              <p class="text-xs text-muted-foreground">
                You'll receive an STK push on your phone
              </p>
            </div>
          </div>
          <form
            onSubmit={handleUpgrade}
            class="flex flex-col sm:flex-row gap-4"
          >
            <input
              type="tel"
              placeholder="M-Pesa number e.g. 0712345678"
              value={phone}
              onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
              class="flex-1 px-4 py-3 bg-background/60 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
              required
            />
            <button
              type="submit"
              disabled={loading || !phone}
              class="bg-primary hover:bg-primary/90 text-primary-foreground font-black px-6 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-xs uppercase tracking-widest disabled:opacity-50 whitespace-nowrap"
            >
              {loading
                ? "Processing..."
                : `Pay ${selectedTier === "pro" ? "KES 4,999" : "KES 14,999"}`}
            </button>
          </form>
        </div>
      )}

      {/* Billing Model */}
      <div class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl">
        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">
          Billing Model
        </p>
        <div class="flex flex-wrap gap-2 mb-5">
          {[
            { value: "free", label: "Free" },
            { value: "pay_per_document", label: "Pay Per Document" },
            { value: "subscription", label: "Subscription" },
          ].map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setBillingModel(m.value)}
              class={`px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-widest transition-all ${
                billingModel === m.value
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                  : "bg-background/40 border border-border/30 text-muted-foreground hover:text-foreground hover:border-primary/30"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p class="text-sm text-muted-foreground mb-4">
          {billingModel === "pay_per_document"
            ? "Charge a small fee per MOU finalization and download."
            : billingModel === "subscription"
            ? "Flat monthly subscription for unlimited usage within your tier."
            : "Free access with limited features."}
        </p>
        <button
          type="button"
          onClick={saveBillingModel}
          disabled={loading}
          class="px-5 py-2.5 rounded-full border border-border/30 bg-background/40 text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save Model"}
        </button>
      </div>

      {message && (
        <div
          class={`p-4 rounded-xl text-sm font-bold border ${
            message.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : "bg-rose-500/10 border-rose-500/20 text-rose-400"
          }`}
        >
          {message.type === "success" ? "✅ " : "❌ "}
          {message.text}
        </div>
      )}
    </div>
  );
}

// ─── Wallet Tab ───────────────────────────────────────────────────────────────
function WalletTab({ tenantId: _tenantId }: { tenantId: string }) {
  const [wallet, setWallet] = useState<
    { balance: number; transactions: WalletTransaction[] } | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState("");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [toppingUp, setToppingUp] = useState(false);
  const [polling, setPolling] = useState(false);
  const [message, setMessage] = useState<
    { text: string; type: "success" | "error" } | null
  >(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchWallet = async () => {
    try {
      const res = await fetch("/api/settings/wallet");
      if (res.ok) setWallet(await res.json());
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const handleTopUp = async (e: Event) => {
    e.preventDefault();
    const amount = selectedAmount || Number(customAmount);
    if (!phone || !amount || amount < 100) {
      setMessage({
        text: "Enter phone number and minimum KES 100",
        type: "error",
      });
      return;
    }
    setToppingUp(true);
    setMessage(null);
    try {
      const res = await fetch("/api/settings/wallet-topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, amount }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({
          text:
            "Check your phone for the M-Pesa PIN prompt. Tokens added after confirmation.",
          type: "success",
        });
        setPolling(true);
        let attempts = 0;
        pollRef.current = setInterval(async () => {
          attempts++;
          await fetchWallet();
          if (attempts >= 30) {
            clearInterval(pollRef.current!);
            pollRef.current = null;
            setPolling(false);
          }
        }, 2000);
      } else {
        setMessage({
          text: data.error || "Failed to initiate top-up",
          type: "error",
        });
      }
    } catch {
      setMessage({
        text: "Connection error. Please try again.",
        type: "error",
      });
    } finally {
      setToppingUp(false);
    }
  };

  if (loading) {
    return (
      <div class="flex items-center justify-center py-20">
        <div class="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div class="space-y-8">
      {/* Balance */}
      <div class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl flex items-center justify-between">
        <div>
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
            Token Balance
          </p>
          <p class="text-5xl font-black tracking-tight">
            {fmt(wallet?.balance ?? 0)}{" "}
            <span class="text-xl font-bold text-muted-foreground">tokens</span>
          </p>
          {polling && (
            <p class="mt-2 text-xs font-bold text-primary animate-pulse">
              ⏳ Waiting for M-Pesa confirmation...
            </p>
          )}
        </div>
        <div class="text-7xl opacity-10 select-none">⬡</div>
      </div>

      {/* Token Economy */}
      <div class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl">
        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">
          Token Pricing
        </p>
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {TOKEN_PRICING.map((item) => (
            <div
              key={item.action}
              class="p-4 rounded-xl border border-border/20 bg-background/40 text-center hover:border-primary/20 transition-colors"
            >
              <div class="text-2xl mb-2">{item.icon}</div>
              <p class="text-xs text-muted-foreground leading-tight mb-2">
                {item.action}
              </p>
              <p class="text-sm font-black text-primary">{item.tokens} tkn</p>
            </div>
          ))}
        </div>
      </div>

      {/* Top-up */}
      <div class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl">
        <div class="flex items-center gap-3 mb-6">
          <span class="text-2xl">📱</span>
          <div>
            <h3 class="font-black tracking-tight">Top Up via M-Pesa</h3>
            <p class="text-xs text-muted-foreground">KES 1 = 1 Token</p>
          </div>
        </div>
        <form onSubmit={handleTopUp} class="space-y-6">
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
              Select Amount (KES)
            </p>
            <div class="flex flex-wrap gap-2">
              {TOP_UP_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setSelectedAmount(p);
                    setCustomAmount("");
                  }}
                  class={`px-4 py-2.5 rounded-full border font-black text-sm transition-all ${
                    selectedAmount === p
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border/40 bg-background/40 hover:bg-background/60"
                  }`}
                >
                  {fmt(p)}
                </button>
              ))}
              <input
                type="number"
                min="100"
                placeholder="Custom..."
                value={customAmount}
                onInput={(e) => {
                  setCustomAmount((e.target as HTMLInputElement).value);
                  setSelectedAmount(null);
                }}
                class="px-4 py-2.5 rounded-full border border-border/40 bg-background/40 text-sm w-28 focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
              M-Pesa Number
            </p>
            <div class="flex flex-col sm:flex-row gap-3">
              <input
                type="tel"
                placeholder="0712 345 678"
                value={phone}
                onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
                class="flex-1 max-w-xs px-4 py-3 bg-background/60 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
              />
              <button
                type="submit"
                disabled={toppingUp || !phone ||
                  (!selectedAmount && !customAmount)}
                class="bg-primary hover:bg-primary/90 text-primary-foreground font-black px-6 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-xs uppercase tracking-widest disabled:opacity-50 whitespace-nowrap"
              >
                {toppingUp
                  ? "Initiating..."
                  : `Top Up${
                    selectedAmount || customAmount
                      ? ` KES ${fmt(selectedAmount || Number(customAmount))}`
                      : ""
                  }`}
              </button>
            </div>
          </div>
        </form>
        {message && (
          <div
            class={`mt-4 p-4 rounded-xl text-sm font-bold border ${
              message.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/20 text-rose-400"
            }`}
          >
            {message.text}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl">
        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">
          Transaction History
        </p>
        {wallet?.transactions && wallet.transactions.length > 0
          ? (
            <div class="divide-y divide-border/20">
              {wallet.transactions.map((tx) => (
                <div
                  key={tx.transaction_id}
                  class="flex items-center justify-between py-4"
                >
                  <div class="flex items-center gap-3">
                    <div
                      class={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black ${
                        tx.type === "deposit"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-rose-500/10 text-rose-400"
                      }`}
                    >
                      {tx.type === "deposit" ? "↑" : "↓"}
                    </div>
                    <div>
                      <p class="text-sm font-bold">
                        {tx.description || (tx.type === "deposit"
                          ? "M-Pesa Top-up"
                          : "Token Deduction")}
                      </p>
                      <p class="text-xs text-muted-foreground">
                        {fmtDate(tx.created_at)}
                      </p>
                    </div>
                  </div>
                  <p
                    class={`font-black text-lg ${
                      tx.type === "deposit"
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {tx.type === "deposit" ? "+" : "-"}
                    {fmt(tx.amount)}
                  </p>
                </div>
              ))}
            </div>
          )
          : (
            <div class="py-12 text-center">
              <p class="text-4xl mb-3 opacity-20">⬡</p>
              <p class="text-sm text-muted-foreground font-bold">
                No transactions yet
              </p>
              <p class="text-xs text-muted-foreground mt-1">
                Top up your wallet to get started
              </p>
            </div>
          )}
      </div>
    </div>
  );
}

// ─── Invoices Tab ─────────────────────────────────────────────────────────────
function InvoicesTab() {
  const mockInvoices = [
    {
      id: "INV-2024-001",
      date: "2024-01-01",
      amount: 4999,
      status: "paid",
      tier: "Professional",
    },
    {
      id: "INV-2024-002",
      date: "2024-02-01",
      amount: 4999,
      status: "paid",
      tier: "Professional",
    },
    {
      id: "INV-2024-003",
      date: "2024-03-01",
      amount: 4999,
      status: "pending",
      tier: "Professional",
    },
  ];

  return (
    <div class="space-y-6">
      <div class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl">
        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-6">
          Payment History
        </p>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-border/30">
                {["Invoice", "Date", "Plan", "Amount", "Status", "Action"].map((
                  h,
                ) => (
                  <th
                    key={h}
                    class={`text-[10px] font-black uppercase tracking-widest text-muted-foreground pb-3 pr-4 ${
                      h === "Action" ? "text-right" : "text-left"
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody class="divide-y divide-border/20">
              {mockInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  class="hover:bg-background/30 transition-colors"
                >
                  <td class="py-4 pr-4 font-mono text-xs text-muted-foreground">
                    {inv.id}
                  </td>
                  <td class="py-4 pr-4 text-sm">
                    {new Date(inv.date).toLocaleDateString("en-KE", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td class="py-4 pr-4 text-sm">{inv.tier}</td>
                  <td class="py-4 pr-4 font-bold">KES {fmt(inv.amount)}</td>
                  <td class="py-4 pr-4">
                    <span
                      class={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        inv.status === "paid"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td class="py-4 text-right">
                    <button
                      type="button"
                      class="px-3 py-1.5 rounded-lg border border-border/30 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
                    >
                      ↓ PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p class="text-xs text-muted-foreground px-1">
        Invoices are generated automatically after each successful M-Pesa
        payment and can be used for corporate accounting and KRA VAT filing.
      </p>
    </div>
  );
}

// ─── Billing Info Tab ─────────────────────────────────────────────────────────
function BillingInfoTab() {
  const [saved, setSaved] = useState(false);
  const handleSave = (e: Event) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div class="space-y-6">
      <form
        onSubmit={handleSave}
        class="p-6 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl space-y-6"
      >
        <div>
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
            Billing Contact & Tax Details
          </p>
          <p class="text-sm text-muted-foreground">
            These details are stamped on all generated invoices.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
              Billing Contact Name
            </label>
            <input
              type="text"
              placeholder="Full name"
              class="w-full px-4 py-3 bg-background/60 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
            />
          </div>
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
              Billing Email
            </label>
            <input
              type="email"
              placeholder="billing@company.com"
              class="w-full px-4 py-3 bg-background/60 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
              KRA PIN
            </label>
            <input
              type="text"
              placeholder="e.g. A001234567X"
              class="w-full px-4 py-3 bg-background/60 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm font-mono"
            />
          </div>
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
              VAT Registration (Optional)
            </label>
            <input
              type="text"
              placeholder="VAT number"
              class="w-full px-4 py-3 bg-background/60 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
            Billing Address
          </label>
          <textarea
            rows={3}
            placeholder="Street address, city, postal code, country"
            class="w-full px-4 py-3 bg-background/60 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm resize-none"
          />
        </div>

        <div class="flex items-center gap-4">
          <button
            type="submit"
            class="bg-primary hover:bg-primary/90 text-primary-foreground font-black px-6 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-xs uppercase tracking-widest"
          >
            Save Billing Info
          </button>
          {saved && (
            <p class="text-sm font-bold text-emerald-400 animate-fade-in">
              ✅ Saved successfully
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

// ─── Team Usage Tab ──────────────────────────────────────────────────────────
interface TeamMemberUsage {
  id: string;
  name: string;
  email: string;
  role: string;
  tokens_used: number;
  agreements_created: number;
  ai_scans: number;
  pdf_downloads: number;
  last_active: string;
  monthly_budget: number | null;
}

function TeamUsageTab() {
  const [members, setMembers] = useState<TeamMemberUsage[]>([]);
  const [sortBy, setSortBy] = useState<"tokens" | "agreements" | "scans">(
    "tokens",
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/team/usage")
      .then((res) => res.json())
      .then((data) => {
        setMembers(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load team usage:", err);
        setIsLoading(false);
      });
  }, []);

  if (isLoading) {
    return (
      <div class="flex items-center justify-center p-12">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary">
        </div>
      </div>
    );
  }

  const totalTokens = members.reduce((s, m) => s + m.tokens_used, 0);

  const sorted = [...members].sort((a, b) => {
    if (sortBy === "tokens") return b.tokens_used - a.tokens_used;
    if (sortBy === "agreements") {
      return b.agreements_created - a.agreements_created;
    }
    return b.ai_scans - a.ai_scans;
  });

  const roleColor = (role: string) => {
    if (role === "admin") return "text-primary border-primary/30 bg-primary/10";
    if (role === "editor") {
      return "text-emerald-400 border-emerald-500/20 bg-emerald-500/10";
    }
    return "text-muted-foreground border-border/30 bg-background/40";
  };

  const activityColor = (last: string) => {
    if (last === "Today" || last === "Yesterday") return "bg-emerald-500";
    if (last.includes("day")) return "bg-amber-500";
    return "bg-rose-500";
  };

  return (
    <div class="space-y-8">
      {/* Summary row */}
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total Members",
            value: members.length,
            sub: `${
              members.filter((m) => m.last_active === "Today").length
            } active today`,
          },
          {
            label: "Total Tokens Used",
            value: fmt(totalTokens),
            sub: "this billing period",
          },
          {
            label: "Agreements Created",
            value: members.reduce((s, m) => s + m.agreements_created, 0),
            sub: "by the team",
          },
          {
            label: "AI Scans Run",
            value: members.reduce((s, m) => s + m.ai_scans, 0),
            sub: "synthesis + risk",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            class="p-5 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl"
          >
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
              {stat.label}
            </p>
            <p class="text-2xl font-black tracking-tight">{stat.value}</p>
            <p class="text-xs text-muted-foreground mt-1">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* Sort controls */}
      <div class="flex items-center gap-3">
        <span class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Sort by
        </span>
        {(["tokens", "agreements", "scans"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSortBy(s)}
            class={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
              sortBy === s
                ? "bg-primary text-primary-foreground"
                : "bg-background/40 border border-border/30 text-muted-foreground hover:text-foreground"
            }`}
          >
            {s === "tokens"
              ? "Token Burn"
              : s === "agreements"
              ? "Agreements"
              : "AI Scans"}
          </button>
        ))}
      </div>

      {/* Member rows */}
      <div class="space-y-3">
        {sorted.map((member, i) => {
          const burnPct = totalTokens > 0
            ? (member.tokens_used / totalTokens) * 100
            : 0;
          const budgetPct = member.monthly_budget
            ? Math.min((member.tokens_used / member.monthly_budget) * 100, 100)
            : null;
          return (
            <div
              key={member.id}
              class="p-5 rounded-2xl border border-border/30 bg-background/40 backdrop-blur-xl hover:border-primary/20 transition-all"
            >
              <div class="flex items-start justify-between gap-4 mb-4">
                {/* Avatar + info */}
                <div class="flex items-center gap-3">
                  <div class="relative">
                    <div class="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-black text-sm text-primary">
                      {member.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                    <span
                      class={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background ${
                        activityColor(member.last_active)
                      }`}
                    />
                  </div>
                  <div>
                    <div class="flex items-center gap-2">
                      <p class="font-bold text-sm">{member.name}</p>
                      {i === 0 && (
                        <span class="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-black uppercase tracking-wider">
                          Top Spender
                        </span>
                      )}
                    </div>
                    <p class="text-xs text-muted-foreground">{member.email}</p>
                  </div>
                </div>

                {/* Right: role badge + last active */}
                <div class="text-right shrink-0">
                  <span
                    class={`inline-block px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider ${
                      roleColor(member.role)
                    }`}
                  >
                    {member.role}
                  </span>
                  <p class="text-xs text-muted-foreground mt-1">
                    {member.last_active}
                  </p>
                </div>
              </div>

              {/* Stats row */}
              <div class="grid grid-cols-3 gap-3 mb-4">
                {[
                  {
                    label: "Tokens",
                    value: fmt(member.tokens_used),
                    icon: "⬡",
                  },
                  {
                    label: "Agreements",
                    value: member.agreements_created,
                    icon: "✍️",
                  },
                  { label: "AI Scans", value: member.ai_scans, icon: "🧠" },
                ].map((s) => (
                  <div
                    key={s.label}
                    class="text-center p-2.5 rounded-xl bg-background/40 border border-border/20"
                  >
                    <p class="text-base mb-0.5">{s.icon}</p>
                    <p class="font-black text-sm">{s.value}</p>
                    <p class="text-[10px] text-muted-foreground uppercase tracking-widest">
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Token burn bar */}
              <div class="space-y-1">
                <div class="flex justify-between text-[10px] text-muted-foreground">
                  <span>Share of team token usage</span>
                  <span class="font-bold text-foreground">
                    {burnPct.toFixed(1)}%
                  </span>
                </div>
                <div class="h-1.5 rounded-full bg-background/60 border border-border/20 overflow-hidden">
                  <div
                    class={`h-full rounded-full transition-all duration-700 ${
                      burnPct > 60
                        ? "bg-rose-500"
                        : burnPct > 30
                        ? "bg-amber-500"
                        : "bg-primary"
                    }`}
                    style={{ width: `${burnPct}%` }}
                  />
                </div>

                {/* Budget bar if set */}
                {budgetPct !== null && (
                  <div class="mt-2 space-y-1">
                    <div class="flex justify-between text-[10px] text-muted-foreground">
                      <span>
                        Monthly budget: {fmt(member.monthly_budget!)} tokens
                      </span>
                      <span
                        class={`font-bold ${
                          budgetPct > 80 ? "text-rose-400" : "text-foreground"
                        }`}
                      >
                        {budgetPct.toFixed(0)}% used
                      </span>
                    </div>
                    <div class="h-1.5 rounded-full bg-background/60 border border-border/20 overflow-hidden">
                      <div
                        class={`h-full rounded-full transition-all duration-700 ${
                          budgetPct > 80 ? "bg-rose-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${budgetPct}%` }}
                      />
                    </div>
                    {budgetPct > 80 && (
                      <p class="text-[10px] text-rose-400 font-bold">
                        ⚠ Approaching budget limit
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer note */}
      <div class="p-4 rounded-2xl border border-dashed border-border/30 bg-background/20">
        <p class="text-xs text-muted-foreground">
          💡 <strong>Coming soon:</strong>{" "}
          Set per-user monthly token budgets and receive alerts when team
          members approach their limits. Usage data refreshes every billing
          cycle.
        </p>
      </div>
    </div>
  );
}

// ─── Main Island ──────────────────────────────────────────────────────────────
export default function BillingManager(
  { currentTier, currentBillingModel, tenantId }: BillingManagerProps,
) {
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  return (
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left sidebar tabs */}
      <div class="lg:col-span-3 space-y-1 lg:sticky lg:top-24">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            class={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-bold transition-all ${
              activeTab === tab.id
                ? "bg-primary/10 border border-primary/30 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-background/40 border border-transparent"
            }`}
          >
            <span class="text-base w-5 text-center opacity-60 shrink-0">
              {tab.icon}
            </span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Right content panel */}
      <div class="lg:col-span-9">
        {activeTab === "overview" && (
          <OverviewTab
            currentTier={currentTier}
            currentBillingModel={currentBillingModel}
            tenantId={tenantId}
          />
        )}
        {activeTab === "wallet" && <WalletTab tenantId={tenantId} />}
        {activeTab === "invoices" && <InvoicesTab />}
        {activeTab === "billing-info" && <BillingInfoTab />}
        {activeTab === "team-usage" && <TeamUsageTab />}
      </div>
    </div>
  );
}
