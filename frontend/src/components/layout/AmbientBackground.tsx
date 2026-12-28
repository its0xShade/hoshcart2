export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-canvas" aria-hidden>
      {/* Ambient iOS 26 mesh orbs */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            "radial-gradient(62% 48% at 86% -4%, var(--orb-1) 0%, transparent 68%)",
            "radial-gradient(52% 44% at 8% 22%, var(--orb-2) 0%, transparent 68%)",
            "radial-gradient(54% 46% at 78% 96%, var(--orb-3) 0%, transparent 70%)",
            "radial-gradient(44% 38% at 18% 88%, var(--orb-4) 0%, transparent 70%)",
          ].join(", "),
        }}
      />

      {/* Diagonal soft caustic light wash */}
      <div className="ambient-sheen absolute inset-0" />

      {/* Subtle porcelain micro-texture (zero-cost pure CSS) */}
      <div className="ambient-texture absolute inset-0" />
    </div>
  );
}
