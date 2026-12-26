import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronLeft } from "lucide-react";

import { Latin } from "@/components/ui/BiDi";
import { BrandMark } from "@/components/ui/BrandMark";
import { RateNote } from "@/components/ui/RateNote";
import { serverFetch } from "@/lib/api";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { CompareSummary, Rate } from "@/lib/types";

export const revalidate = 180;

export const metadata: Metadata = {
  title: "مقایسه اکانت‌های هوش مصنوعی",
  description:
    "مقایسه کامل اکانت‌های ChatGPT Plus، Claude Pro، Cursor Pro و Perplexity Pro از نظر قیمت، امکانات و بهترین کاربرد؛ کدام برای شما مناسب‌تر است؟",
  alternates: { canonical: "/compare" },
  openGraph: {
    title: "مقایسه اکانت‌های هوش مصنوعی | هوش کارت",
    description: "تفاوت‌های اکانت‌های هوش مصنوعی را از نظر قیمت، امکانات و بهترین کاربرد ببینید.",
    type: "website",
    locale: "fa_IR",
  },
};

export default async function CompareIndexPage() {
  const [compares, rate] = await Promise.all([serverFetch<CompareSummary[]>("/compare"), serverFetch<Rate>("/rates")]);
  const comparisons = compares ?? [];

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "مقایسه اکانت‌های هوش مصنوعی",
      url: `${siteUrl()}/compare`,
      inLanguage: "fa-IR",
    },
    breadcrumbLd([
      { name: "خانه", path: "/" },
      { name: "مقایسه‌ها", path: "/compare" },
    ]),
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">مقایسه‌ها</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <p className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          راهنمای انتخاب
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.3] text-ink">
          کدام اکانت هوش مصنوعی را انتخاب کنم؟
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          قیمت، امکانات و بهترین کاربرد هر سرویس را کنار هم ببینید.
        </p>
        <div className="mt-5">
          <RateNote rate={rate} />
        </div>
      </header>

      {comparisons.length === 0 ? (
        <div className="surface mt-10 rounded-[28px] p-10 text-center text-[15px] text-ink-muted">
          هنوز مقایسه‌ای ثبت نشده است.
        </div>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {comparisons.map((item) => (
            <article key={item.slug} className="surface glass-hover relative flex h-full flex-col rounded-[28px] p-6">
              <div className="flex items-center gap-2">
                <span
                  className="grid size-10 place-items-center rounded-[13px]"
                  style={{ background: `color-mix(in srgb, ${item.a.accent} 15%, transparent)` }}
                >
                  <BrandMark brand={item.a.brand} accent={item.a.accent} className="size-5" />
                </span>
                <span className="text-xs font-semibold text-ink-faint">در برابر</span>
                <span
                  className="grid size-10 place-items-center rounded-[13px]"
                  style={{ background: `color-mix(in srgb, ${item.b.accent} 15%, transparent)` }}
                >
                  <BrandMark brand={item.b.brand} accent={item.b.accent} className="size-5" />
                </span>
              </div>

              <h2 className="mt-4 text-[length:var(--text-title)] font-bold leading-[1.5] text-ink">
                <Link href={`/compare/${item.slug}`} className="after:absolute after:inset-0">
                  <Latin>{item.a.name}</Latin> یا <Latin>{item.b.name}</Latin>؟
                </Link>
              </h2>
              <p className="mt-2 text-[15px] leading-8 text-ink-muted">{item.description}</p>

              <dl className="mt-5 space-y-2.5 rounded-[18px] bg-[var(--surface-2)] p-4 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-ink-muted">{item.a.name}</dt>
                  <dd className="tabular font-bold text-ink">از {formatToman(item.a.min_price_irr)} تومان</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-ink-muted">{item.b.name}</dt>
                  <dd className="tabular font-bold text-ink">از {formatToman(item.b.min_price_irr)} تومان</dd>
                </div>
                {rate ? (
                  <div className="flex items-baseline justify-between gap-3 border-t border-[var(--separator)] pt-2.5">
                    <dt className="text-ink-faint">معادل دلاری</dt>
                    <dd className="tabular text-ink-muted">
                      ≈ {formatUsd(usdFromIrr(item.a.min_price_irr, rate.usd_toman))} و{" "}
                      {formatUsd(usdFromIrr(item.b.min_price_irr, rate.usd_toman))} دلار
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                <span className="text-xs text-ink-faint">
                  {faDigits(item.a.stock + item.b.stock)} اکانت آماده تحویل
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ice">
                  مشاهده مقایسه
                  <ArrowLeft className="size-4" aria-hidden />
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
