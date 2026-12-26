import type { ReactNode } from "react";

const tones: Record<string, string> = {
  mint: "bg-mint/10 text-mint border-mint/25",
  amber: "bg-amber/10 text-amber border-amber/25",
  rose: "bg-rose/10 text-rose border-rose/25",
  ice: "bg-ice/10 text-ice border-ice/25",
  muted: "bg-surface-soft text-ink-muted border-line",
};

const dots: Record<string, string> = {
  mint: "bg-mint",
  amber: "bg-amber",
  rose: "bg-rose",
  ice: "bg-ice",
  muted: "bg-ink-faint",
};

export function StatusPill({ tone = "muted", children, pulse = false }: { tone?: string; children: ReactNode; pulse?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none ${tones[tone] ?? tones.muted}`}
    >
      <span className={`size-1.5 rounded-full ${dots[tone] ?? dots.muted} ${pulse ? "animate-pulse-soft" : ""}`} aria-hidden />
      {children}
    </span>
  );
}
