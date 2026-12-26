import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { StarRating } from "@/components/products/StarRating";
import { StatusPill } from "@/components/ui/StatusPill";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import type { Product, Rate } from "@/lib/types";

export function ProductCard({ product, rate = null }: { product: Product; rate?: Rate | null }) {
  const accent = product.accent || "#7DD3FC";
  const initial = (product.brand || product.name || "?").trim().slice(0, 1).toUpperCase();
  return (
    <Link
      href={`/products/${product.slug}`}
      className="glass glass-hover group relative block cursor-pointer overflow-hidden rounded-[24px] p-5"
    >
      <div
        className="pointer-events-none absolute -top-24 -left-16 size-52 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-30"
        style={{ background: accent }}
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-start justify-between">
          <span
            className="grid size-11 place-items-center rounded-2xl border border-line text-base font-bold"
            style={{ background: `${accent}1a`, color: accent }}
            aria-hidden
          >
            {initial}
          </span>
          <StatusPill tone={product.stock > 0 ? "mint" : "muted"}>
            {product.stock > 0 ? `${faDigits(product.stock)} موجود` : "ناموجود"}
          </StatusPill>
        </div>

        <h3 className="mt-4 text-lg font-semibold text-ink">{product.name}</h3>
        <p className="mt-1 min-h-[2.6rem] text-[13px] leading-6 text-ink-muted line-clamp-2">{product.tagline}</p>
        {product.rating_count > 0 ? (
          <div className="mt-2 flex items-center gap-1.5">
            <StarRating value={product.rating_average} size={12} />
            <span className="tabular text-[11px] text-ink-muted">
              {faDigits(product.rating_average.toFixed(1))} ({faDigits(product.rating_count)} نظر)
            </span>
          </div>
        ) : null}

        <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
          <div>
            <p className="text-[11px] text-ink-faint">شروع از</p>
            <p className="tabular mt-0.5 text-lg font-semibold text-ink">
              {formatToman(product.min_price_irr)}
              <span className="ms-1 text-xs font-normal text-ink-muted">تومان</span>
            </p>
            {rate ? (
              <p className="tabular mt-0.5 text-[11px] text-ink-faint">
                ≈ {formatUsd(usdFromIrr(product.min_price_irr, rate.usd_toman))} دلار
              </p>
            ) : null}
          </div>
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-ink-muted transition-all duration-300 group-hover:border-ice/40 group-hover:bg-ice/10 group-hover:text-ice">
            <ArrowLeft className="size-4" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
