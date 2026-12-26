import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, ShieldCheck } from "lucide-react";

import { StarRating } from "@/components/products/StarRating";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
import { Latin } from "@/components/ui/BiDi";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { RateNote } from "@/components/ui/RateNote";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { CompareDetail, Rate } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const detail = await serverFetch<CompareDetail>(`/compare/${slug}`);
  if (!detail) return { title: "مقایسه پیدا نشد" };
  const title = `${detail.a.name} یا ${detail.b.name}؟ مقایسه کامل`;
  const description = detail.description;
  return {
    title,
    description,
    alternates: { canonical: `/compare/${detail.slug}` },
    openGraph: { title: `${title} | هوش کارت`, description, type: "article", locale: "fa_IR" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CompareDetailPage({ params }: Props) {
  const { slug } = await params;
  const [detail, rate] = await Promise.all([
    serverFetch<CompareDetail>(`/compare/${slug}`),
    serverFetch<Rate>("/rates"),
  ]);
  if (!detail) notFound();

  const { a, b } = detail;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: detail.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: detail.title,
      itemListElement: [a, b].map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: product.name,
        url: `${siteUrl()}/products/${product.slug}`,
      })),
    },
    breadcrumbLd([
      { name: "خانه", path: "/" },
      { name: "مقایسه‌ها", path: "/compare" },
      { name: detail.title, path: `/compare/${detail.slug}` },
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
        <Link href="/compare" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          مقایسه‌ها
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">
          {a.name} و {b.name}
        </span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <h1 className="text-[length:var(--text-display-s)] font-extrabold leading-[1.3] text-ink">
          مقایسه <Latin>{a.name}</Latin> و <Latin>{b.name}</Latin>
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">{detail.description}</p>
        <div className="mt-5">
          <RateNote rate={rate} />
        </div>
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {[a, b].map((product, index) => (
          <article key={product.id} className="surface glass-hover relative flex flex-col rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid size-11 place-items-center rounded-[14px]"
                  style={{ background: `color-mix(in srgb, ${product.accent} 15%, transparent)` }}
                >
                  <BrandMark brand={product.brand} accent={product.accent} className="size-5" />
                </span>
                <span className="ltr-isolate text-sm font-semibold text-ink-muted">{product.brand}</span>
              </div>
              <StatusPill tone={product.stock > 0 ? "mint" : "muted"} dot>
                {product.stock > 0 ? `${faDigits(product.stock)} اکانت آماده` : "ناموجود"}
              </StatusPill>
            </div>

            <h2 className="mt-4 text-[length:var(--text-section)] font-extrabold text-ink">
              <Latin>{product.name}</Latin>
            </h2>
            <p className="mt-2 max-w-[52ch] text-[15px] leading-8 text-ink-muted">{product.tagline}</p>
            {product.rating_count > 0 ? (
              <div className="mt-3">
                <StarRating value={product.rating_average} size={14} showValue count={product.rating_count} />
              </div>
            ) : null}

            <p className="tabular mt-5 text-2xl font-extrabold text-ink">
              از {formatToman(product.min_price_irr)} <span className="text-sm font-medium text-ink-muted">تومان</span>
            </p>
            {rate ? (
              <p className="tabular mt-1 text-xs text-ink-faint">
                ≈ {formatUsd(usdFromIrr(product.min_price_irr, rate.usd_toman))} دلار
              </p>
            ) : null}

            {product.features.length > 0 ? (
              <ul className="mt-5 space-y-2">
                {product.features.slice(0, 4).map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm leading-7 text-ink-muted">
                    <Check className="mt-1 size-4 shrink-0 text-ice" strokeWidth={2.5} aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            ) : null}

            <Button
              href={`/products/${product.slug}`}
              className="mt-6 w-full"
              variant={index === 0 ? "primary" : "secondary"}
            >
              خرید {product.name}
            </Button>
          </article>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">
          جدول مقایسه <Latin>{a.name}</Latin> و <Latin>{b.name}</Latin>
        </h2>

        <div className="glass mt-6 hidden overflow-hidden rounded-[28px] md:block">
          <table className="w-full text-right text-[15px]">
            <thead className="border-b border-[var(--separator)] text-sm text-ink-muted">
              <tr>
                <th className="w-40 px-5 py-4 font-medium">معیار</th>
                <th className="px-5 py-4 font-bold text-ink">{a.name}</th>
                <th className="px-5 py-4 font-bold text-ink">{b.name}</th>
              </tr>
            </thead>
            <tbody>
              {detail.rows.map((row) => (
                <tr key={row.label} className="border-b border-[var(--separator)] last:border-0">
                  <td className="px-5 py-4 align-top text-sm text-ink-faint">{row.label}</td>
                  <td className="px-5 py-4 align-top leading-8 text-ink">{row.a}</td>
                  <td className="px-5 py-4 align-top leading-8 text-ink">{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 space-y-3 md:hidden">
          {detail.rows.map((row) => (
            <div key={row.label} className="surface rounded-[22px] p-5">
              <p className="text-sm font-bold text-ink">{row.label}</p>
              <div className="mt-3 space-y-2.5">
                <div className="rounded-[14px] bg-[var(--surface-2)] p-3">
                  <p className="text-xs font-semibold text-ink-faint">{a.name}</p>
                  <p className="mt-1 text-sm leading-7 text-ink">{row.a}</p>
                </div>
                <div className="rounded-[14px] bg-[var(--surface-2)] p-3">
                  <p className="text-xs font-semibold text-ink-faint">{b.name}</p>
                  <p className="mt-1 text-sm leading-7 text-ink">{row.b}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-strong rim relative mt-14 overflow-hidden rounded-[32px] p-7 sm:p-10">
        <div
          className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full opacity-60 blur-3xl"
          style={{ background: "var(--orb-1)" }}
          aria-hidden
        />
        <div className="relative grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">کدام را انتخاب کنیم؟</h2>
          <div>
            <p className="max-w-[60ch] text-[15px] leading-9 text-ink-muted">{detail.verdict}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button href={`/products/${a.slug}`} size="sm">
                خرید {a.name}
              </Button>
              <Button href={`/products/${b.slug}`} size="sm" variant="secondary">
                خرید {b.name}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">
          سوالات پرتکرار درباره <Latin>{a.name}</Latin> و <Latin>{b.name}</Latin>
        </h2>
        <div className="mt-6">
          <FaqAccordion faqs={detail.faqs} />
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/compare"
          className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <ChevronLeft className="size-4 rotate-180" aria-hidden />
          همه مقایسه‌ها
        </Link>
        <span className="inline-flex items-center gap-2 text-xs text-ink-faint">
          <ShieldCheck className="size-4 text-mint" aria-hidden />
          همه اکانت‌ها با گارانتی تعویض و تحویل آنی
        </span>
      </div>
    </div>
  );
}
