/**
 * AmbientBackground — Global ambient layer (Layer 0 from design_framework.md).
 * Renders slowly drifting gradient orbs behind the entire application.
 * Fixed position, z-index: -1, pointer-events: none.
 * Adapts to current theme via CSS variables.
 */
export default function AmbientBackground() {
  return (
    <div
      class="fixed inset-0 overflow-hidden pointer-events-none"
      style={{ zIndex: -1 }}
      aria-hidden="true"
    >
      {/* Orb 1: Primary / Cream glow — top left */}
      <div
        class="glow-orb animate-drift-slow"
        style={{
          width: "600px",
          height: "600px",
          top: "-10%",
          left: "-5%",
          background:
            "radial-gradient(circle, hsl(var(--ambient-1) / 0.08) 0%, transparent 70%)",
        }}
      />

      {/* Orb 2: Teal accent — center right */}
      <div
        class="glow-orb animate-drift"
        style={{
          width: "500px",
          height: "500px",
          top: "30%",
          right: "-8%",
          background:
            "radial-gradient(circle, hsl(var(--ambient-2) / 0.06) 0%, transparent 70%)",
          animationDelay: "-8s",
        }}
      />

      {/* Orb 3: Purple accent — bottom left */}
      <div
        class="glow-orb animate-drift-slow"
        style={{
          width: "450px",
          height: "450px",
          bottom: "5%",
          left: "15%",
          background:
            "radial-gradient(circle, hsl(var(--ambient-3) / 0.05) 0%, transparent 70%)",
          animationDelay: "-15s",
        }}
      />

      {/* Subtle noise texture overlay */}
      <div class="noise-overlay absolute inset-0" />
    </div>
  );
}
