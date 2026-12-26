export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-canvas transition-colors duration-300" />
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,var(--orb-b),transparent_60%)]" />
      <div className="animate-drift-a absolute -top-40 -right-32 size-[620px] rounded-full bg-[radial-gradient(circle_at_center,var(--orb-a),transparent_65%)] blur-2xl" />
      <div className="animate-drift-b absolute top-1/3 -left-40 size-[560px] rounded-full bg-[radial-gradient(circle_at_center,var(--orb-b),transparent_65%)] blur-2xl" />
      <div className="absolute bottom-[-20%] left-1/2 size-[700px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,var(--orb-c),transparent_65%)] blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(to_left,var(--grid-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--grid-line)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]" />
      <div className="noise absolute inset-0 opacity-[var(--noise-opacity)] mix-blend-soft-light" />
    </div>
  );
}
