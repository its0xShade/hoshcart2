export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-canvas" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background: [
            "radial-gradient(60% 45% at 85% 0%, var(--orb-1) 0%, transparent 70%)",
            "radial-gradient(50% 42% at 10% 25%, var(--orb-2) 0%, transparent 70%)",
            "radial-gradient(52% 44% at 75% 95%, var(--orb-3) 0%, transparent 72%)",
            "radial-gradient(40% 35% at 22% 85%, var(--orb-4) 0%, transparent 72%)",
          ].join(", "),
        }}
      />
    </div>
  );
}
