import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronLeft, Scale, ShieldCheck, Sparkles } from "lucide-react";

import { StarRating } from "@/components/products/StarRating";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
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
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-10 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="cursor-pointer transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/compare" className="cursor-pointer transition-colors hover:text-ink">
          مقایسه‌ها
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">
          {a.name} و {b.name}
        </span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-ice/25 bg-ice/10 px-3 py-1.5 text-[11.5px] font-medium text-ice">
          <Scale className="size-3.5" aria-hidden />
          مقایسه تخصصی
        </span>
        <h1 className="mt-4 text-3xl font-bold leading-[1.5] tracking-tight text-balance sm:text-4xl">
          مقایسه {a.name} و {b.name}
        </h1>
        <p className="mt-3 text-sm leading-8 text-ink-muted">{detail.description}</p>
        <RateNote rate={rate} className="mt-4" />
      </header>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {[a, b].map((product) => {
          const accent = product.accent || "#7DD3FC";
          const initial = (product.brand || product.name).trim().slice(0, 1).toUpperCase();
          return (
            <article key={product.id} className="glass relative overflow-hidden rounded-[28px] p-6 sm:p-7">
              <div
                className="pointer-events-none absolute -top-24 -left-16 size-64 rounded-full opacity-20 blur-3xl"
                style={{ background: accent }}
                aria-hidden
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="grid size-12 place-items-center rounded-2xl border border-line text-lg font-bold"
                    style={{ background: `${accent}1f`, color: accent }}
                    aria-hidden
                  >
                    {initial}
                  </span>
                  <StatusPill tone={product.stock > 0 ? "mint" : "muted"} pulse={product.stock > 0}>
                    {product.stock > 0 ? `${faDigits(product.stock)} اکانت آماده` : "ناموجود"}
                  </StatusPill>
                </div>
                <p className="mt-5 text-[11.5px] font-medium" style={{ color: accent }}>
                  {product.brand}
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">{product.name}</h2>
                <p className="mt-2 text-[13px] leading-7 text-ink-muted">{product.tagline}</p>
                {product.rating_count > 0 ? (
                  <div className="mt-2.5">
                    <StarRating value={product.rating_average} size={13} showValue count={product.rating_count} />
                  </div>
                ) : null}

                <p className="tabular mt-4 text-lg font-bold text-ink">
                  از {formatToman(product.min_price_irr)} <span className="text-[12px] font-normal text-ink-muted">تومان</span>
                </p>
                {rate ? (
                  <p className="tabular mt-0.5 text-[11.5px] text-ink-faint">
                    ≈ {formatUsd(usdFromIrr(product.min_price_irr, rate.usd_toman))} دلار
                  </p>
                ) : null}

                {product.features.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {product.features.slice(0, 4).map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-[12.5px] leading-6 text-ink-muted">
                        <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-mint/15 text-mint">
                          <Check className="size-2.5" strokeWidth={3} aria-hidden />
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                ) : null}

                <Button href={`/products/${product.slug}`} className="mt-6 w-full" size="md">
                  خرید {product.name}
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="glass mt-6 overflow-hidden rounded-[28px]">
        <div className="border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-ink">جدول مقایسه {a.name} و {b.name}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-right text-[13px]">
            <thead className="border-b border-line bg-surface-soft text-[12px] text-ink-muted">
              <tr>
                <th className="w-40 px-5 py-3.5 font-medium">معیار</th>
                <th className="px-5 py-3.5 font-semibold text-ink">{a.name}</th>
                <th className="px-5 py-3.5 font-semibold text-ink">{b.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {detail.rows.map((row) => (
                <tr key={row.label} className="transition-colors hover:bg-surface-soft">
                  <td className="px-5 py-3.5 align-top text-[12px] text-ink-faint">{row.label}</td>
                  <td className="px-5 py-3.5 align-top leading-7 text-ink">{row.a}</td>
                  <td className="px-5 py-3.5 align-top leading-7 text-ink">{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass relative mt-6 overflow-hidden rounded-[28px] p-6 sm:p-8">
        <div className="pointer-events-none absolute -bottom-24 -right-16 size-72 rounded-full bg-ice/15 opacity-40 blur-3xl" aria-hidden />
        <div className="relative">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Sparkles className="size-4 text-ice" aria-hidden />
            کدام را انتخاب کنیم؟
          </h2>
          <p className="mt-3 text-[14px] leading-9 text-ink-muted">{detail.verdict}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button href={`/products/${a.slug}`} size="sm">
              خرید {a.name}
            </Button>
            <Button href={`/products/${b.slug}`} size="sm" variant="secondary">
              خرید {b.name}
            </Button>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-bold tracking-tight text-ink">سوالات پرتکرار درباره {a.name} و {b.name}</h2>
        <div className="mt-4">
          <FaqAccordion faqs={detail.faqs} />
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <Link href="/compare" className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-ink-muted transition-colors hover:text-ink">
          <ArrowRight className="size-4" aria-hidden />
          همه مقایسه‌ها
        </Link>
        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-faint">
          <ShieldCheck className="size-3.5 text-mint" aria-hidden />
          همه اکانت‌ها با گارانتی تعویض و تحویل آنی
        </span>
      </div>
    </div>
  );
}
