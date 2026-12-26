import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, Scale } from "lucide-react";

import { RateNote } from "@/components/ui/RateNote";
import { serverFetch } from "@/lib/api";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { CompareSummary, Rate } from "@/lib/types";

export const dynamic = "force-dynamic";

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
  const [compares, rate] = await Promise.all([
    serverFetch<CompareSummary[]>("/compare"),
    serverFetch<Rate>("/rates"),
  ]);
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
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-10 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex items-center gap-1.5 text-[12px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="cursor-pointer transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">مقایسه‌ها</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-ice/25 bg-ice/10 px-3 py-1.5 text-[11.5px] font-medium text-ice">
          <Scale className="size-3.5" aria-hidden />
          مقایسه اکانت‌ها
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          کدام اکانت هوش مصنوعی برای شما مناسب‌تر است؟
        </h1>
        <p className="mt-3 text-sm leading-8 text-ink-muted">
          قیمت، امکانات و بهترین کاربرد هر سرویس را کنار هم ببینید و با آگاهی انتخاب کنید. همه اکانت‌ها با تحویل آنی و گارانتی
          تعویض ارائه می‌شوند.
        </p>
        <RateNote rate={rate} className="mt-4" />
      </header>

      {comparisons.length === 0 ? (
        <div className="glass mt-10 rounded-[24px] p-10 text-center text-sm text-ink-muted">
          هنوز مقایسه‌ای ثبت نشده است.
        </div>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {comparisons.map((item) => (
            <article key={item.slug} className="glass glass-hover group flex h-full flex-col rounded-[24px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className="grid size-10 place-items-center rounded-xl border border-line text-sm font-bold"
                    style={{ background: `${item.a.accent}1f`, color: item.a.accent }}
                    aria-hidden
                  >
                    {(item.a.brand || item.a.name).slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-[11px] font-semibold text-ink-faint">VS</span>
                  <span
                    className="grid size-10 place-items-center rounded-xl border border-line text-sm font-bold"
                    style={{ background: `${item.b.accent}1f`, color: item.b.accent }}
                    aria-hidden
                  >
                    {(item.b.brand || item.b.name).slice(0, 1).toUpperCase()}
                  </span>
                </div>
                <span className="rounded-full border border-line bg-surface-soft px-2.5 py-1 text-[10.5px] text-ink-muted">
                  مقایسه
                </span>
              </div>

              <h2 className="mt-4 text-[16px] font-bold leading-7 text-ink">
                <Link href={`/compare/${item.slug}`} className="cursor-pointer transition-colors group-hover:text-ice">
                  {item.a.name} یا {item.b.name}؟
                </Link>
              </h2>
              <p className="mt-2 text-[12.5px] leading-7 text-ink-muted">{item.description}</p>

              <div className="mt-4 grid grid-cols-2 gap-2 text-[11.5px]">
                <div className="rounded-xl border border-line bg-surface-soft px-3 py-2">
                  <p className="text-ink-faint">{item.a.name}</p>
                  <p className="tabular mt-0.5 font-medium text-ink">
                    از {formatToman(item.a.min_price_irr)} تومان
                  </p>
                  {rate ? (
                    <p className="tabular mt-0.5 text-[10.5px] text-ink-faint">
                      ≈ {formatUsd(usdFromIrr(item.a.min_price_irr, rate.usd_toman))} دلار
                    </p>
                  ) : null}
                </div>
                <div className="rounded-xl border border-line bg-surface-soft px-3 py-2">
                  <p className="text-ink-faint">{item.b.name}</p>
                  <p className="tabular mt-0.5 font-medium text-ink">
                    از {formatToman(item.b.min_price_irr)} تومان
                  </p>
                  {rate ? (
                    <p className="tabular mt-0.5 text-[10.5px] text-ink-faint">
                      ≈ {formatUsd(usdFromIrr(item.b.min_price_irr, rate.usd_toman))} دلار
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
                <span className="text-[11px] text-ink-faint">
                  {faDigits(item.a.stock + item.b.stock)} اکانت آماده تحویل
                </span>
                <Link
                  href={`/compare/${item.slug}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-ice transition-colors hover:text-ice-strong"
                >
                  مشاهده مقایسه
                  <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
