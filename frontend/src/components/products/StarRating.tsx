import { Star } from "lucide-react";

import { faDigits } from "@/lib/format";

export function StarRating({
  value,
  size = 14,
  showValue = false,
  count,
  className = "",
}: {
  value: number;
  size?: number;
  showValue?: boolean;
  count?: number;
  className?: string;
}) {
  const rounded = Math.round(value);
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`} aria-label={`امتیاز ${faDigits(value)} از ۵`}>
      <span className="inline-flex items-center gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            style={{ width: size, height: size }}
            className={star <= rounded ? "fill-amber text-amber" : "text-ink-faint/50"}
            strokeWidth={1.8}
          />
        ))}
      </span>
      {showValue ? (
        <span className="tabular text-[13px] font-semibold text-ink">
          {faDigits(value.toFixed(1))}
          {typeof count === "number" ? (
            <span className="font-normal text-ink-faint"> ({faDigits(count)} نظر)</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
