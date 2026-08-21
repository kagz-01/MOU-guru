import { Handlers, PageProps } from "$fresh/server.ts";
import { queryObject } from "../../database/connection.ts";

interface VerifyData {
  mou: {
    mou_id: string;
    title: string;
    reference_no: string;
    status: string;
    pqc_hash: string | null;
    blockchain_tx_hash: string | null;
    start_date: string;
    end_date: string;
  } | null;
  verification: {
    is_anchored: boolean;
    is_hash_matched: boolean;
    simulation_mode: boolean;
    chain_hash: string | null;
    explorer_url: string | null;
    message: string;
  } | null;
  error: string | null;
}

export const handler: Handlers<VerifyData> = {
  async GET(req, ctx) {
    const url = new URL(req.url);
    const ref = url.searchParams.get("ref")?.trim();

    if (!ref) {
      return ctx.render({ mou: null, verification: null, error: null });
    }

    try {
      // Public lookup by reference number — no auth required
      const results = await queryObject(
        `SELECT mou_id, title, reference_no, status, pqc_hash, blockchain_tx_hash, start_date, end_date
         FROM mous WHERE reference_no = $1 LIMIT 1`,
        [ref],
      );

      if (results.length === 0) {
        return ctx.render({
          mou: null,
          verification: null,
          error: `No agreement found with reference "${ref}".`,
        });
      }

      const mou = results[0] as VerifyData["mou"];

      // Check on-chain status
      const simulationMode = !Deno.env.get("MOU_REGISTRY_ADDRESS") ||
        Deno.env.get("MOU_REGISTRY_ADDRESS") ===
          "0x0000000000000000000000000000000000000000";

      let chainHash = "";
      let reverifyLabel = "Verify on-chain";
      if (!simulationMode && mou?.blockchain_tx_hash) {
        try {
          const { verifyMouOnChain } = await import(
            "../../services/blockchain.ts"
          );
          chainHash = await verifyMouOnChain(mou.mou_id);
          reverifyLabel = "Re-verify on-chain";
        } catch {
          // Verification failed — treat as not anchored
        }
      }

      const isAnchored = !!chainHash && chainHash.length > 0;
      const isHashMatched = isAnchored && !!mou?.pqc_hash &&
        chainHash === mou.pqc_hash;

      const verification: VerifyData["verification"] = {
        is_anchored: isAnchored || !!mou?.blockchain_tx_hash,
        is_hash_matched: isHashMatched,
        simulation_mode: simulationMode,
        chain_hash: chainHash || null,
        explorer_url: mou?.blockchain_tx_hash && !simulationMode
          ? `https://amoy.polygonscan.com/tx/${mou.blockchain_tx_hash}`
          : null,
        message: simulationMode
          ? "Running in simulation mode — on-chain data is simulated. " +
            `Click "${reverifyLabel}" below to verify on completion of MouRegistry deployment.`
          : isHashMatched
          ? "Verified: Integrity cryptographically proven on Polygon blockchain."
          : mou?.blockchain_tx_hash
          ? "Anchored on-chain, but hash mismatch detected. " +
            `(Use "${reverifyLabel}" to re-verify after content fix.)`
          : "Not yet anchored on-chain. " +
            `(Use "${reverifyLabel}" to verify once anchored.)`,
      };

      return ctx.render({ mou, verification, error: null });
    } catch (_err) {
      return ctx.render({
        mou: null,
        verification: null,
        error: "Verification failed. Please try again.",
      });
    }
  },
};

export default function PublicVerifyPage(
  { data }: PageProps<VerifyData>,
) {
  const { mou, verification, error } = data;

  return (
    <div class="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header class="border-b-4 border-foreground">
        <div class="max-w-3xl mx-auto px-6 py-8">
          <h1 class="text-2xl sm:text-3xl md:text-4xl font-serif font-black tracking-tighter uppercase">
            Verify Agreement
          </h1>
          <p class="text-muted-foreground mt-3 uppercase tracking-widest text-sm">
            Independent blockchain verification — no login required.
          </p>
        </div>
      </header>

      <main class="max-w-3xl mx-auto px-6 py-12 space-y-8">
        {/* Search Form */}
        <form method="GET" class="flex gap-3">
          <input
            type="text"
            name="ref"
            defaultValue={mou?.reference_no || ""}
            placeholder="Enter agreement reference number (e.g., MOU-2026-001)"
            class="flex-1 px-5 py-3.5 rounded-xl border-2 border-foreground bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary text-sm font-mono"
          />
          <button
            type="submit"
            class="px-6 py-3.5 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm border-2 border-foreground shadow-[4px_4px_0px_0px_currentColor] shadow-foreground hover:shadow-[2px_2px_0px_0px_currentColor] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
          >
            Verify
          </button>
        </form>

        {/* Error */}
        {error && (
          <div class="p-5 border-2 border-red-500/30 bg-red-500/5 rounded-xl">
            <p class="text-red-400 text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Results */}
        {mou && verification && (
          <div class="space-y-6">
            {/* Verification Status Banner */}
            <div
              class={`p-6 border-2 rounded-xl ${
                verification.is_hash_matched
                  ? "border-emerald-500/30 bg-emerald-500/5"
                  : verification.is_anchored
                  ? "border-amber-500/30 bg-amber-500/5"
                  : "border-border bg-foreground/5"
              }`}
            >
              <div class="flex items-start gap-4">
                <div
                  class={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                    verification.is_hash_matched
                      ? "bg-emerald-500/20"
                      : verification.is_anchored
                      ? "bg-amber-500/20"
                      : "bg-foreground/10"
                  }`}
                >
                  {verification.is_hash_matched
                    ? (
                      <svg
                        class="w-6 h-6 text-emerald-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )
                    : verification.is_anchored
                    ? (
                      <svg
                        class="w-6 h-6 text-amber-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                        />
                      </svg>
                    )
                    : (
                      <svg
                        class="w-6 h-6 text-muted-foreground"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    )}
                </div>
                <div>
                  <h2 class="font-bold text-lg">
                    {verification.is_hash_matched
                      ? "Verified Authentic"
                      : verification.is_anchored
                      ? "Anchored — Hash Mismatch"
                      : "Not Yet Anchored"}
                  </h2>
                  <p class="text-sm text-muted-foreground mt-1">
                    {verification.message}
                  </p>
                </div>
              </div>
            </div>

            {/* Agreement Details */}
            <div class="border-2 border-border rounded-xl overflow-hidden">
              <div class="p-4 bg-foreground/5 border-b border-border">
                <h3 class="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Agreement Details
                </h3>
              </div>
              <div class="p-5 space-y-4">
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Title
                    </p>
                    <p class="text-sm font-bold">{mou.title}</p>
                  </div>
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Reference
                    </p>
                    <p class="text-sm font-mono font-bold">
                      {mou.reference_no}
                    </p>
                  </div>
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Status
                    </p>
                    <span class="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border border-primary/20 bg-primary/10 text-primary">
                      {mou.status}
                    </span>
                  </div>
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Execution Window
                    </p>
                    <p class="text-sm font-mono">
                      {new Date(mou.start_date).toLocaleDateString()} →{" "}
                      {new Date(mou.end_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Cryptographic Proof */}
            <div class="border-2 border-border rounded-xl overflow-hidden">
              <div class="p-4 bg-foreground/5 border-b border-border">
                <h3 class="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Cryptographic Proof
                </h3>
              </div>
              <div class="p-5 space-y-3">
                {mou.pqc_hash && (
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Stored Hash (SHA-256)
                    </p>
                    <p class="text-xs font-mono break-all bg-foreground/10 p-2 rounded">
                      {mou.pqc_hash}
                    </p>
                  </div>
                )}
                {mou.blockchain_tx_hash && (
                  <div>
                    <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      Blockchain Transaction
                    </p>
                    <p class="text-xs font-mono break-all bg-foreground/10 p-2 rounded">
                      {mou.blockchain_tx_hash}
                    </p>
                  </div>
                )}
                {verification.explorer_url && (
                  <a
                    href={verification.explorer_url}
                    target="_blank"
                    rel="noreferrer"
                    class="inline-flex items-center gap-2 text-xs font-bold text-primary hover:underline mt-2"
                  >
                    View on PolygonScan →
                  </a>
                )}
                {verification.simulation_mode && (
                  <p class="text-[10px] text-amber-400 font-medium mt-2">
                    ⚡ Simulation mode — deploy MouRegistry contract for real
                    on-chain verification.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
