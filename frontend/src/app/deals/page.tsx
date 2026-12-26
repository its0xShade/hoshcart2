import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, Flame, Sparkles, Tag, Zap } from "lucide-react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { RateNote } from "@/components/ui/RateNote";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import { breadcrumbLd, jsonLd } from "@/lib/seo";
import type { Product, Rate } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پیشنهادهای ویژه و تخفیف‌ها",
  description: "اکانت‌های هوش مصنوعی تخفیف‌دار با تحویل آنی، گارانتی تعویض و بهترین قیمت روز.",
  alternates: { canonical: "/deals" },
};

export default async function DealsPage() {
  const [products, rate] = await Promise.all([serverFetch<Product[]>("/products"), serverFetch<Rate>("/rates")]);
  const deals = (products ?? [])
    .flatMap((product) =>
      product.plans
        .filter((plan) => plan.is_active)
        .map((plan) => {
          const discount =
            plan.compare_at_price_irr && plan.compare_at_price_irr > plan.price_irr
              ? Math.round((1 - plan.price_irr / plan.compare_at_price_irr) * 100)
              : 0;
          return { product, plan, discount };
        }),
    )
    .sort((a, b) => b.discount - a.discount || a.plan.price_irr - b.plan.price_irr);

  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "پیشنهادهای ویژه", path: "/deals" },
  ]);

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">پیشنهادهای ویژه</span>
      </nav>

      <header className="glass-strong rim relative mt-6 overflow-hidden rounded-[32px] p-7 sm:p-10 lg:p-12">
        <div
          className="pointer-events-none absolute -end-20 -top-24 size-80 rounded-full opacity-45 blur-3xl"
          style={{ background: "var(--accent)" }}
          aria-hidden
        />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-ice/12 px-3.5 py-1.5 text-xs font-semibold text-ice">
            <Flame className="size-3.5" aria-hidden />
            پیشنهادهای فعال امروز
          </p>
          <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
            بهترین قیمت اکانت‌های هوش مصنوعی
          </h1>
          <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
            پلن‌های دارای تخفیف و به‌صرفه‌ترین اشتراک‌های سه‌ماهه و یک‌ماهه با تحویل آنی و گارانتی کامل.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <RateNote rate={rate} />
            <span className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-ink-muted">
              <Zap className="size-3.5 text-ice" aria-hidden />
              موجودی و تخفیف‌ها به‌روز از انبار
            </span>
          </div>
        </div>
      </header>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {deals.map(({ product, plan, discount }) => {
          const inStock = plan.stock > 0;
          return (
            <article key={plan.id} className="surface glass-hover flex flex-col rounded-[28px] p-6">
              <div className="flex items-start justify-between gap-3">
                <span
                  className="grid size-12 place-items-center rounded-[16px]"
                  style={{ background: `color-mix(in srgb, ${product.accent} 15%, transparent)` }}
                >
                  <BrandMark brand={product.brand} accent={product.accent} className="size-6" />
                </span>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {discount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-mint/14 px-2.5 py-1 text-xs font-bold text-mint">
                      <Tag className="size-3" aria-hidden />
                      {faDigits(discount)}٪ تخفیف
                    </span>
                  ) : null}
                  <StatusPill tone={inStock ? "ice" : "muted"} dot>
                    {inStock ? `${faDigits(plan.stock)} موجود` : "ناموجود"}
                  </StatusPill>
                </div>
              </div>

              <p className="ltr-isolate mt-4 text-right text-xs font-semibold text-ink-faint">{product.brand}</p>
              <h2 className="mt-1 text-xl font-extrabold text-ink">{product.name}</h2>
              <p className="mt-1 text-sm text-ink-muted">
                پلن {plan.name} · {faDigits(plan.duration_days)} روز گارانتی تعویض
              </p>

              <div className="mt-5 rounded-[18px] bg-[var(--surface-2)] p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="tabular text-2xl font-extrabold text-ink">
                    {formatToman(plan.price_irr)}
                    <span className="ms-1 text-xs font-medium text-ink-muted">تومان</span>
                  </p>
                  {plan.compare_at_price_irr && plan.compare_at_price_irr > plan.price_irr ? (
                    <span className="tabular text-sm text-ink-faint line-through">
                      {formatToman(plan.compare_at_price_irr)}
                    </span>
                  ) : null}
                </div>
                {rate ? (
                  <p className="tabular mt-1 text-xs text-ink-faint">
                    ≈ {formatUsd(usdFromIrr(plan.price_irr, rate.usd_toman))} دلار یا USDT
                  </p>
                ) : null}
              </div>

              <div className="mt-auto pt-5">
                {inStock ? (
                  <Button href={`/products/${product.slug}?plan=${plan.id}`} className="w-full">
                    <Sparkles className="size-4" aria-hidden />
                    خرید با این قیمت
                    <ArrowLeft className="size-4" aria-hidden />
                  </Button>
                ) : (
                  <Button disabled className="w-full">
                    موجودی تمام شده
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
