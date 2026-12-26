import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, ChevronLeft, Scale, ShieldCheck, Sparkles } from "lucide-react";

import { PlanPicker } from "@/components/products/PlanPicker";
import { ReviewsSection } from "@/components/products/ReviewsSection";
import { StarRating } from "@/components/products/StarRating";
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
  return { title: product.name, description: product.tagline };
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
  const productCompares = (compares ?? []).filter((item) => item.a.slug === product.slug || item.b.slug === product.slug);

  const accent = product.accent || "#7DD3FC";
  const initial = (product.brand || product.name).trim().slice(0, 1).toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-10 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <nav className="flex items-center gap-1.5 text-[12px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="cursor-pointer transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/products" className="cursor-pointer transition-colors hover:text-ink">
          محصولات
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="glass relative overflow-hidden rounded-[28px] p-6 sm:p-8">
            <div
              className="pointer-events-none absolute -top-32 -right-20 size-80 rounded-full opacity-25 blur-3xl"
              style={{ background: accent }}
              aria-hidden
            />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className="grid size-14 place-items-center rounded-2xl border border-line text-xl font-bold"
                  style={{ background: `${accent}1f`, color: accent }}
                  aria-hidden
                >
                  {initial}
                </span>
                <StatusPill tone={product.stock > 0 ? "mint" : "muted"} pulse={product.stock > 0}>
                  {product.stock > 0 ? `${faDigits(product.stock)} اکانت آماده تحویل` : "موجودی تمام شده"}
                </StatusPill>
              </div>

              <p className="mt-6 text-[12px] font-medium" style={{ color: accent }}>
                {product.brand}
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{product.name}</h1>
              <p className="mt-3 text-base leading-8 text-ink-muted">{product.tagline}</p>
              {product.rating_count > 0 ? (
                <a href="#reviews" className="mt-3 inline-flex cursor-pointer items-center gap-2 transition-opacity hover:opacity-80">
                  <StarRating value={product.rating_average} size={15} showValue count={product.rating_count} />
                </a>
              ) : null}
              <p className="mt-4 text-sm leading-8 text-ink-muted">{product.description}</p>

              {product.features.length > 0 ? (
                <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                  {product.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface-soft px-3.5 py-3 text-[13px] leading-6 text-ink">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-mint/15 text-mint">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div className="glass mt-4 rounded-[24px] p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Sparkles className="size-4 text-ice" aria-hidden />
              چرا خرید از هوش کارت؟
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-[13px] font-medium text-ink">تحویل آنی</p>
                <p className="mt-1 text-[12px] leading-6 text-ink-muted">اکانت بلافاصله پس از تأیید پرداخت در داشبورد شماست.</p>
              </div>
              <div>
                <p className="text-[13px] font-medium text-ink">کد ورود خودکار</p>
                <p className="mt-1 text-[12px] leading-6 text-ink-muted">کد ۶ رقمی 2FA را بدون انتظار از داشبورد بگیرید.</p>
              </div>
              <div>
                <p className="text-[13px] font-medium text-ink">گارانتی تعویض</p>
                <p className="mt-1 text-[12px] leading-6 text-ink-muted">در طول دوره اشتراک، خرابی اکانت رایگان جایگزین می‌شود.</p>
              </div>
            </div>
          </div>

          {productCompares.length > 0 ? (
            <div className="glass mt-4 rounded-[24px] p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Scale className="size-4 text-ice" aria-hidden />
                  مقایسه {product.name} با سایر اکانت‌ها
                </h2>
                <Link
                  href={`/buy/${product.slug}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-ice transition-colors hover:text-ice-strong"
                >
                  راهنمای کامل خرید
                  <ArrowLeft className="size-3.5" aria-hidden />
                </Link>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {productCompares.map((item) => {
                  const other = item.a.slug === product.slug ? item.b : item.a;
                  return (
                    <Link
                      key={item.slug}
                      href={`/compare/${item.slug}`}
                      className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft px-3.5 py-3 text-[13px] text-ink transition-colors hover:border-ice/30"
                    >
                      <span>
                        {product.name} یا {other.name}؟
                      </span>
                      <ArrowLeft className="size-3.5 shrink-0 text-ice transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <PlanPicker plans={product.plans} user={user} slug={product.slug} rate={rate} />
          <div className="mt-3 flex justify-center">
            <RateNote rate={rate} />
          </div>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-ink-faint">
            <ShieldCheck className="size-3.5 text-mint" aria-hidden />
            پرداخت امن · اطلاعات اکانت رمزنگاری‌شده ذخیره می‌شود
          </p>
        </div>
      </div>

      <ReviewsSection slug={product.slug} user={user} initial={reviewData} />
    </div>
  );
}
