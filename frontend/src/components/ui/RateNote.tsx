import { CircleDollarSign } from "lucide-react";

import { formatRate } from "@/lib/format";
import type { Rate } from "@/lib/types";

export function RateNote({ rate, className = "" }: { rate: Rate | null; className?: string }) {
  if (!rate) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-soft px-3 py-1.5 text-[11px] text-ink-muted ${className}`}
    >
      <CircleDollarSign className="size-3.5 text-ice" aria-hidden />
      نرخ لحظه‌ای: ۱ دلار = <span className="tabular font-medium text-ink">{formatRate(rate.usd_toman)}</span> تومان
      {rate.stale ? <span className="text-ink-faint">(نرخ دستی)</span> : null}
    </span>
  );
}
