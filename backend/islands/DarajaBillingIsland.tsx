import { useState } from "preact/hooks";

export default function DarajaBillingIsland({ currentTier, tenantId }: { currentTier: string, tenantId: string }) {
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [selectedTier, setSelectedTier] = useState("pro");
  const [message, setMessage] = useState<{ text: string, type: "success" | "error" } | null>(null);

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
        setMessage({ text: data.message || "Please check your phone for the M-Pesa PIN prompt.", type: "success" });
      } else {
        setMessage({ text: data.error || "Failed to initiate payment", type: "error" });
      }
    } catch (err) {
      setMessage({ text: "An error occurred while connecting to the billing service.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="mt-8">
      <div class="grid md:grid-cols-2 gap-8">
        
        {/* Pro Tier */}
        <div class={`p-6 rounded-2xl border ${selectedTier === 'pro' ? 'border-emerald-500 bg-emerald-900/20' : 'border-slate-700 bg-slate-800/50'} cursor-pointer transition-all`} onClick={() => setSelectedTier("pro")}>
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-xl font-bold text-white">Professional</h3>
            {currentTier === 'pro' && <span class="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-xs rounded-full">Current Plan</span>}
          </div>
          <p class="text-3xl font-extrabold text-white mb-2">KES 4,999 <span class="text-sm font-normal text-slate-400">/mo</span></p>
          <ul class="text-slate-300 text-sm space-y-2 mb-6">
            <li>✓ Up to 50 Active MOUs</li>
            <li>✓ Blockchain Anchorage</li>
            <li>✓ Email & SMS Reminders</li>
          </ul>
        </div>

        {/* Enterprise Tier */}
        <div class={`p-6 rounded-2xl border ${selectedTier === 'enterprise' ? 'border-cyan-500 bg-cyan-900/20' : 'border-slate-700 bg-slate-800/50'} cursor-pointer transition-all`} onClick={() => setSelectedTier("enterprise")}>
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-xl font-bold text-white">Enterprise</h3>
            {currentTier === 'enterprise' && <span class="px-3 py-1 bg-cyan-500/20 text-cyan-400 text-xs rounded-full">Current Plan</span>}
          </div>
          <p class="text-3xl font-extrabold text-white mb-2">KES 14,999 <span class="text-sm font-normal text-slate-400">/mo</span></p>
          <ul class="text-slate-300 text-sm space-y-2 mb-6">
            <li>✓ Unlimited MOUs</li>
            <li>✓ Custom AI Models</li>
            <li>✓ Dedicated Account Manager</li>
          </ul>
        </div>
      </div>

      {currentTier !== selectedTier && (
        <div class="mt-8 bg-slate-900/50 border border-slate-700 p-6 rounded-2xl backdrop-blur-sm">
          <h4 class="text-lg font-bold text-white mb-4">Upgrade via M-Pesa</h4>
          <form onSubmit={handleUpgrade} class="flex flex-col md:flex-row gap-4">
            <input 
              type="text" 
              placeholder="Enter M-Pesa Number (e.g. 0712345678)" 
              required
              class="flex-1 bg-slate-800 border border-slate-600 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500"
              value={phone}
              onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
            />
            <button 
              type="submit" 
              disabled={loading}
              class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-8 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? "Processing..." : `Pay KES ${selectedTier === 'pro' ? '4,999' : '14,999'}`}
            </button>
          </form>
          {message && (
            <div class={`mt-4 p-4 rounded-lg text-sm ${message.type === 'success' ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800' : 'bg-red-900/30 text-red-400 border border-red-800'}`}>
              {message.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
