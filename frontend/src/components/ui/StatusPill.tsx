import type { ReactNode } from "react";

const tones: Record<string, string> = {
  mint: "bg-mint/12 text-mint",
  amber: "bg-amber/12 text-amber",
  rose: "bg-rose/12 text-rose",
  ice: "bg-ice/12 text-ice",
  muted: "bg-surface-2 text-ink-muted",
};

const dots: Record<string, string> = {
  mint: "bg-mint",
  amber: "bg-amber",
  rose: "bg-rose",
  ice: "bg-ice",
  muted: "bg-ink-faint",
};

export function StatusPill({
  tone = "muted",
  children,
  pulse = false,
  dot = false,
}: {
  tone?: string;
  children: ReactNode;
  pulse?: boolean;
  dot?: boolean;
}) {
  const key = tones[tone] ? tone : "muted";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none ${tones[key]}`}
    >
      {dot || pulse ? (
        <span
          className={`size-1.5 shrink-0 rounded-full ${dots[key]} ${pulse ? "animate-pulse" : ""}`}
          aria-hidden
        />
      ) : null}
      {children}
    </span>
  );
}
