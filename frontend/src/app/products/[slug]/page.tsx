import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, KeyRound, ShieldCheck, Zap } from "lucide-react";

import { MobileBuyBar } from "@/components/products/MobileBuyBar";
import { PlanComparisonTable } from "@/components/products/PlanComparisonTable";
import { PlanPicker } from "@/components/products/PlanPicker";
import { ReviewsSection } from "@/components/products/ReviewsSection";
import { StarRating } from "@/components/products/StarRating";
import { Latin } from "@/components/ui/BiDi";
import { BrandMark } from "@/components/ui/BrandMark";
import { RateNote } from "@/components/ui/RateNote";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { getCurrentUser, getToken } from "@/lib/auth";
import { faDigits } from "@/lib/format";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { CompareSummary, Product, ProductReviews, Rate } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await serverFetch<Product>(`/products/${slug}`);
  if (!product) return { title: "محصول پیدا نشد" };
  const description = `${product.tagline} خرید آنی با تحویل لحظه‌ای و گارانتی تعویض.`;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { title: `${product.name} | هوش کارت`, description, type: "website", locale: "fa_IR" },
    twitter: { card: "summary_large_image", title: product.name, description },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const token = await getToken();
  const [product, user, compares, reviews, rate] = await Promise.all([
    serverFetch<Product>(`/products/${slug}`),
    getCurrentUser(),
    serverFetch<CompareSummary[]>("/compare"),
    serverFetch<ProductReviews>(`/products/${slug}/reviews`, { token }),
    serverFetch<Rate>("/rates"),
  ]);
  if (!product) notFound();
  const reviewData: ProductReviews = reviews ?? {
    summary: { average: 0, count: 0, distribution: {} },
    items: [],
    can_review: false,
    my_review: null,
  };
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      brand: { "@type": "Brand", name: product.brand },
      url: `${siteUrl()}/products/${product.slug}`,
      offers: product.plans.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: plan.price_irr,
        priceCurrency: "IRR",
        availability: plan.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: `${siteUrl()}/products/${product.slug}`,
      })),
      ...(product.rating_count > 0
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: product.rating_average,
              reviewCount: product.rating_count,
              bestRating: 5,
              worstRating: 1,
            },
          }
        : {}),
    },
    breadcrumbLd([
      { name: "خانه", path: "/" },
      { name: "محصولات", path: "/products" },
      { name: product.name, path: `/products/${product.slug}` },
    ]),
  ];
  const productCompares = (compares ?? []).filter(
    (item) => item.a.slug === product.slug || item.b.slug === product.slug,
  );

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-28 pt-28 sm:px-8 sm:pt-36 lg:pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/products" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          محصولات
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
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
              {product.stock > 0 ? `${faDigits(product.stock)} اکانت آماده تحویل` : "موجودی تمام شده"}
            </StatusPill>
          </div>

          <h1 className="mt-4 text-[length:var(--text-display-s)] font-extrabold leading-[1.25] text-ink">
            <Latin>{product.name}</Latin>
          </h1>
          <p className="mt-4 max-w-[52ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
            {product.tagline}
          </p>
          {product.rating_count > 0 ? (
            <a href="#reviews" className="mt-4 inline-flex items-center gap-2 transition-opacity hover:opacity-80">
              <StarRating value={product.rating_average} size={16} showValue count={product.rating_count} />
            </a>
          ) : null}
          <p className="mt-6 max-w-[65ch] text-[15px] leading-8 text-ink-muted">{product.description}</p>

          {product.features.length > 0 ? (
            <ul className="mt-8 grid gap-2 sm:grid-cols-2">
              {product.features.map((feature) => (
                <li
                  key={feature}
                  className="glass flex items-start gap-2.5 rounded-[16px] px-4 py-3 text-[15px] leading-7 text-ink"
                >
                  <Check className="mt-1 size-4 shrink-0 text-ice" strokeWidth={2.5} aria-hidden />
                  {feature}
                </li>
              ))}
            </ul>
          ) : null}

          <PlanComparisonTable plans={product.plans} rate={rate} />

          <div className="mt-12">
            <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">چرا خرید از هوش کارت</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { icon: Zap, title: "تحویل آنی", text: "اکانت بلافاصله پس از تأیید پرداخت در داشبورد شماست." },
                { icon: KeyRound, title: "کد ورود خودکار", text: "کد شش‌رقمی 2FA را بدون انتظار از داشبورد بگیرید." },
                { icon: ShieldCheck, title: "گارانتی تعویض", text: "در طول دوره اشتراک، خرابی اکانت رایگان جایگزین می‌شود." },
              ].map((item) => (
                <div key={item.title} className="surface rounded-[24px] p-5">
                  <span className="grid size-10 place-items-center rounded-[13px] bg-ice/10 text-ice">
                    <item.icon className="size-[18px]" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-7 text-ink-muted">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          {productCompares.length > 0 ? (
            <div className="mt-12">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">مقایسه با سایر اکانت‌ها</h2>
                <Link
                  href={`/buy/${product.slug}`}
                  className="inline-flex h-11 items-center text-sm font-semibold text-ice"
                >
                  راهنمای کامل خرید
                </Link>
              </div>
              <div className="mt-5 space-y-2">
                {productCompares.map((item) => {
                  const other = item.a.slug === product.slug ? item.b : item.a;
                  return (
                    <Link
                      key={item.slug}
                      href={`/compare/${item.slug}`}
                      className="glass glass-hover flex min-h-14 items-center justify-between gap-3 rounded-[18px] px-4 py-3 text-[15px] font-medium text-ink"
                    >
                      <span>
                        <Latin>{product.name}</Latin> یا <Latin>{other.name}</Latin>؟
                      </span>
                      <ChevronLeft className="size-4 shrink-0 text-ice" aria-hidden />
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <PlanPicker
            plans={product.plans}
            user={user}
            slug={product.slug}
            rate={rate}
            productMeta={{ name: product.name, brand: product.brand, accent: product.accent }}
          />
          <div className="mt-4 flex justify-center">
            <RateNote rate={rate} />
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-ink-faint">
            <ShieldCheck className="size-4 shrink-0 text-mint" aria-hidden />
            پرداخت امن، اطلاعات اکانت فقط برای شما نمایش داده می‌شود
          </p>
        </div>
      </div>

      <ReviewsSection slug={product.slug} user={user} initial={reviewData} />
      <MobileBuyBar priceIrr={product.min_price_irr} />
    </div>
  );
}
