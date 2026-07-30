import { useEffect, useRef, useState } from "preact/hooks";

interface WalletTransaction {
  transaction_id: string;
  type: "deposit" | "deduction";
  amount: number;
  description?: string;
  created_at: string;
}

interface WalletData {
  balance: number;
  transactions: WalletTransaction[];
}

const TOP_UP_PRESETS = [100, 250, 500, 1000, 2500, 5000];

export default function WalletIsland({ _tenantId }: { _tenantId: string }) {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [toppingUp, setToppingUp] = useState(false);
  const [message, setMessage] = useState<
    { text: string; type: "success" | "error" } | null
  >(null);
  const [polling, setPolling] = useState(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchWallet = async () => {
    try {
      const res = await fetch("/api/settings/wallet");
      if (res.ok) {
        const data = await res.json();
        setWallet(data);
      }
    } catch (_) {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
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
            "Check your phone for the M-Pesa PIN prompt. Tokens will be added after confirmation.",
          type: "success",
        });
        setPolling(true);
        pollForBalance();
      } else {
        setMessage({
          text: data.error || "Failed to initiate top-up",
          type: "error",
        });
      }
    } catch (_) {
      setMessage({
        text: "Connection error. Please try again.",
        type: "error",
      });
    } finally {
      setToppingUp(false);
    }
  };

  const pollForBalance = () => {
    let attempts = 0;
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    pollIntervalRef.current = setInterval(async () => {
      attempts++;
      await fetchWallet();
      if (attempts >= 30) {
        clearInterval(pollIntervalRef.current!);
        pollIntervalRef.current = null;
        setPolling(false);
      }
    }, 2000);
  };

  const formatAmount = (n: number) => new Intl.NumberFormat("en-KE").format(n);

  const formatDate = (d: string) => {
    const date = new Date(d);
    return date.toLocaleDateString("en-KE", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div class="flex items-center justify-center py-20">
        <div class="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div class="space-y-12">
      {/* Balance Card */}
      <div class="border-4 border-foreground bg-background p-8 md:p-12 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
        <p class="text-[10px] font-black uppercase tracking-[0.35em] text-muted-foreground mb-4">
          Available Balance
        </p>
        <p class="text-6xl md:text-7xl font-serif font-black tracking-tighter">
          {formatAmount(wallet?.balance ?? 0)}{" "}
          <span class="text-2xl font-bold text-muted-foreground">tokens</span>
        </p>
        {polling && (
          <p class="mt-4 text-sm font-bold text-primary animate-pulse">
            Waiting for M-Pesa confirmation...
          </p>
        )}
      </div>

      {/* Top-up Section */}
      <div class="border-4 border-foreground bg-background p-8 md:p-12 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
        <h2 class="text-3xl font-serif font-black uppercase tracking-tighter mb-8">
          Top Up Wallet
        </h2>

        <form onSubmit={handleTopUp} class="space-y-8">
          {/* Amount Presets */}
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.35em] text-muted-foreground mb-4">
              Select Amount (KES)
            </p>
            <div class="grid grid-cols-3 md:grid-cols-6 gap-3">
              {TOP_UP_PRESETS.map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => {
                    setSelectedAmount(preset);
                    setCustomAmount("");
                  }}
                  class={`p-4 border-4 text-center font-black text-lg transition-all ${
                    selectedAmount === preset
                      ? "border-primary shadow-[4px_4px_0px_0px_currentColor] shadow-primary bg-primary/5"
                      : "border-border hover:border-foreground"
                  }`}
                >
                  {formatAmount(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Amount */}
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.35em] text-muted-foreground mb-4">
              Or Enter Custom Amount
            </p>
            <input
              type="number"
              min="100"
              placeholder="e.g. 750"
              value={customAmount}
              onInput={(e) => {
                setCustomAmount((e.target as HTMLInputElement).value);
                setSelectedAmount(null);
              }}
              class="w-full md:w-64 px-4 py-3 bg-background border-4 border-border text-foreground font-bold text-lg focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          {/* Phone Number */}
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.35em] text-muted-foreground mb-4">
              M-Pesa Phone Number
            </p>
            <input
              type="tel"
              placeholder="0712 345 678"
              value={phone}
              onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
              class="w-full md:w-80 px-4 py-3 bg-background border-4 border-border text-foreground font-bold text-lg focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={toppingUp || !phone || (!selectedAmount && !customAmount)}
            class="btn disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {toppingUp
              ? (
                <span class="flex items-center gap-3">
                  <span class="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
                  Initiating...
                </span>
              )
              : (
                `Top Up ${
                  selectedAmount || customAmount
                    ? `KES ${
                      formatAmount(selectedAmount || Number(customAmount))
                    }`
                    : ""
                }`
              )}
          </button>
        </form>

        {/* Message */}
        {message && (
          <div
            class={`mt-6 p-4 border-4 text-sm font-bold ${
              message.type === "success"
                ? "border-primary bg-primary/5 text-primary"
                : "border-rose-500 bg-rose-500/5 text-rose-400"
            }`}
          >
            {message.text}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div class="border-4 border-foreground bg-background p-8 md:p-12 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
        <h2 class="text-3xl font-serif font-black uppercase tracking-tighter mb-8">
          Recent Transactions
        </h2>

        {wallet?.transactions && wallet.transactions.length > 0
          ? (
            <div class="space-y-1">
              {wallet.transactions.map((tx) => (
                <div
                  key={tx.transaction_id}
                  class="flex items-center justify-between py-4 border-b border-border/50 last:border-0"
                >
                  <div class="flex items-center gap-4">
                    <div
                      class={`w-10 h-10 flex items-center justify-center text-lg font-black ${
                        tx.type === "deposit"
                          ? "bg-primary/10 text-primary"
                          : "bg-rose-500/10 text-rose-400"
                      }`}
                    >
                      {tx.type === "deposit" ? "+" : "-"}
                    </div>
                    <div>
                      <p class="font-bold text-sm">
                        {tx.description ||
                          (tx.type === "deposit" ? "Top-up" : "Deduction")}
                      </p>
                      <p class="text-xs text-muted-foreground">
                        {formatDate(tx.created_at)}
                      </p>
                    </div>
                  </div>
                  <p
                    class={`font-black text-lg ${
                      tx.type === "deposit" ? "text-primary" : "text-rose-400"
                    }`}
                  >
                    {tx.type === "deposit" ? "+" : "-"}
                    {formatAmount(tx.amount)}
                  </p>
                </div>
              ))}
            </div>
          )
          : (
            <p class="text-muted-foreground font-bold text-sm uppercase tracking-widest">
              No transactions yet
            </p>
          )}
      </div>
    </div>
  );
}
