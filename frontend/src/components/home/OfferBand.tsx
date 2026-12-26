import Link from "next/link";
import { ArrowLeft, Sparkles, Zap } from "lucide-react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { faDigits, formatToman } from "@/lib/format";
import type { Product } from "@/lib/types";

export function OfferBand({ products }: { products: Product[] }) {
  const cheapest = [...products]
    .flatMap((product) =>
      product.plans.filter((plan) => plan.is_active && plan.stock > 0).map((plan) => ({ product, plan })),
    )
    .sort((a, b) => a.plan.price_irr - b.plan.price_irr)[0];

  if (!cheapest) return null;

  const discount = cheapest.plan.compare_at_price_irr
    ? Math.round((1 - cheapest.plan.price_irr / cheapest.plan.compare_at_price_irr) * 100)
    : 0;

  return (
    <section className="mx-auto max-w-[1240px] px-5 py-6 sm:px-8">
      <div className="glass-strong rim relative overflow-hidden rounded-[32px] p-7 sm:p-10 lg:p-12">
        <div
          className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full opacity-60 blur-3xl"
          style={{ background: `color-mix(in srgb, ${cheapest.product.accent} 35%, transparent)` }}
          aria-hidden
        />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto] lg:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-ice/10 px-3 py-1.5 text-xs font-semibold text-ice">
              <Zap className="size-3.5" aria-hidden />
              ارزان‌ترین اکانت امروز
            </p>
            <div className="mt-5 flex items-center gap-3">
              <span
                className="grid size-12 place-items-center rounded-[16px]"
                style={{ background: `color-mix(in srgb, ${cheapest.product.accent} 16%, transparent)` }}
              >
                <BrandMark brand={cheapest.product.brand} accent={cheapest.product.accent} className="size-6" />
              </span>
              <div>
                <h2 className="text-[length:var(--text-section)] font-extrabold leading-tight text-ink">
                  {cheapest.product.name}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  پلن {cheapest.plan.name} · {faDigits(cheapest.plan.duration_days)} روز گارانتی
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-end gap-3">
              <p className="tabular text-[clamp(2.2rem,5vw,3.5rem)] font-extrabold leading-none text-ink">
                {formatToman(cheapest.plan.price_irr)}
                <span className="ms-2 align-middle text-base font-medium text-ink-muted">تومان</span>
              </p>
              {discount > 0 ? (
                <span className="mb-1 rounded-full bg-mint/12 px-2.5 py-1 text-xs font-bold text-mint">
                  {faDigits(discount)}٪ تخفیف
                </span>
              ) : null}
              {cheapest.plan.compare_at_price_irr ? (
                <span className="tabular mb-1 text-sm text-ink-faint line-through">
                  {formatToman(cheapest.plan.compare_at_price_irr)}
                </span>
              ) : null}
            </div>
            <p className="mt-4 max-w-[48ch] text-[15px] leading-8 text-ink-muted">
              همین قیمت، تحویل آنی و گارانتی تعویض. موجودی انبار همین لحظه از داشبورد خوانده می‌شود.
            </p>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row lg:flex-col">
            <Button href={`/products/${cheapest.product.slug}`} size="lg">
              <Sparkles className="size-4" aria-hidden />
              خرید {cheapest.product.name}
            </Button>
            <Link
              href="/products"
              className="press inline-flex h-14 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              دیدن همه اکانت‌ها ({faDigits(products.length)})
              <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
