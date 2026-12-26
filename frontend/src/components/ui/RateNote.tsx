import { CircleDollarSign } from "lucide-react";

import { formatRate } from "@/lib/format";
import type { Rate } from "@/lib/types";

export function RateNote({ rate, className = "" }: { rate: Rate | null; className?: string }) {
  if (!rate) return null;
  return (
    <span
      className={`glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] text-ink-muted ${className}`}
    >
      <CircleDollarSign className="size-4 text-ice" aria-hidden />
      نرخ لحظه‌ای: ۱ دلار ={" "}
      <span className="tabular font-semibold text-ink">{formatRate(rate.usd_toman)}</span> تومان
      {rate.stale ? <span className="text-ink-faint">(نرخ دستی)</span> : null}
    </span>
  );
}
