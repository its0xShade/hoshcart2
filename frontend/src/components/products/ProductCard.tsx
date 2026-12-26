import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { BrandMark } from "@/components/ui/BrandMark";
import { StarRating } from "@/components/products/StarRating";
import { StatusPill } from "@/components/ui/StatusPill";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import type { Product, Rate } from "@/lib/types";

const LOCAL_PRODUCT_COVERS = new Set(["chatgpt-plus", "claude-pro", "cursor-pro", "perplexity-pro"]);

export function ProductCard({ product, rate = null }: { product: Product; rate?: Rate | null }) {
  const inStock = product.stock > 0;
  const coverSrc = LOCAL_PRODUCT_COVERS.has(product.slug) ? `/products/${product.slug}.jpg` : null;

  return (
    <article className="surface glass-hover group relative flex h-full flex-col overflow-hidden rounded-[28px]">
      <div className="relative h-40 w-full overflow-hidden">
        {coverSrc ? (
          <Image
            src={coverSrc}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background: `radial-gradient(120% 100% at 85% 20%, color-mix(in srgb, ${product.accent} 45%, transparent) 0%, transparent 60%), linear-gradient(145deg, #0d1324 0%, #161d31 100%)`,
            }}
          />
        )}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0.18),rgba(0,0,0,0.48))]"
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <span
            className="grid size-16 place-items-center rounded-[22px] border border-white/25 bg-black/25 backdrop-blur-md transition-transform duration-500 group-hover:scale-110"
            style={{
              boxShadow: `0 12px 36px -8px ${product.accent}, inset 0 1px 0 rgba(255,255,255,0.35)`,
            }}
          >
            <BrandMark
              brand={product.brand}
              accent="#ffffff"
              className="size-8 drop-shadow-[0_2px_10px_rgba(255,255,255,0.35)]"
            />
          </span>
        </div>
        <span className="absolute end-3 top-3 z-10">
          <StatusPill tone={inStock ? "mint" : "muted"} dot>
            {inStock ? `${faDigits(product.stock)} موجود` : "ناموجود"}
          </StatusPill>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="ltr-isolate text-right text-xs font-semibold text-ink-faint">{product.brand}</p>
        <h3 className="mt-1 text-[length:var(--text-title)] font-bold text-ink">
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 min-h-[3.25rem] text-[15px] leading-7 text-ink-muted">{product.tagline}</p>

        {product.rating_count > 0 ? (
          <div className="mt-3 flex items-center gap-2">
            <StarRating value={product.rating_average} size={14} />
            <span className="tabular text-xs text-ink-muted">
              {faDigits(product.rating_average.toFixed(1))} از {faDigits(product.rating_count)} نظر
            </span>
          </div>
        ) : null}

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-xs text-ink-faint">شروع از</p>
              <p className="tabular mt-0.5 text-xl font-extrabold text-ink">
                {formatToman(product.min_price_irr)}
                <span className="ms-1 text-xs font-medium text-ink-muted">تومان</span>
              </p>
              {rate ? (
                <p className="tabular mt-0.5 text-xs text-ink-faint">
                  ≈ {formatUsd(usdFromIrr(product.min_price_irr, rate.usd_toman))} دلار
                </p>
              ) : null}
            </div>
            <span
              className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-ink transition-colors duration-300 group-hover:bg-[var(--accent)] group-hover:text-white"
              aria-hidden
            >
              <ArrowLeft className="size-4" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
