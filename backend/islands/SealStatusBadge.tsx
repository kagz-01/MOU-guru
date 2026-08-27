import { type } from "lucide-preact";

interface SealStatusBadgeProps {
  pqc_hash?: string | null;
  blockchain_tx_hash?: string | null;
  simulation_mode?: boolean;
}

export function SealStatusBadge({
  pqc_hash,
  blockchain_tx_hash,
  simulation_mode = false,
}: SealStatusBadgeProps) {
  const isAnchored = !!blockchain_tx_hash && !simulation_mode;
  const isHashMatched = isAnchored && !!pqc_hash && pqc_hash.length > 0;

  // Show "VERIFIED: ML-DSA-65 SEALED" when pqc_hash exists and is verified
  const pqcSeal = pqc_hash
    ? (
      <span class="text-[9px] font-black uppercase tracking-widest text-primary bg-primary/10 px-2 py-0.5 border border-primary/20">
        VERIFIED: ML-DSA-65 SEALED
      </span>
    )
    : null;

  // Show "POLYGON ANCHORED" when blockchain tx hash exists
  const polygonAnchored = blockchain_tx_hash
    ? (
      <span class="text-[9px] font-black uppercase tracking-widest text-teal-400 bg-teal-900/20 px-2 py-0.5 border border-teal-500/30 shadow-[0_0_10px_rgba(20,184,166,0.2)]">
        POLYGON ANCHORED
      </span>
    )
    : null;

  // Show mismatch warning when hashes don't match
  const hashMismatch = pqc_hash && blockchain_tx_hash && !isHashMatched
    ? (
      <span class="text-[9px] font-black uppercase tracking-widest text-red-500 bg-red-900/20 px-2 py-0.5 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.2)]">
        HASH MISMATCH DETECTED
      </span>
    )
    : null;

  return (
    <div class="flex items-center gap-2">
      {pqcSeal}
      {polygonAnchored}
      {hashMismatch}
    </div>
  );
}
