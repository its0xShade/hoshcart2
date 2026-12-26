import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, ChevronLeft, CreditCard, Headset, Scale, ShieldCheck, Sparkles, Zap } from "lucide-react";

import { PostCard } from "@/components/blog/PostCard";
import { PlanPicker } from "@/components/products/PlanPicker";
import { StarRating } from "@/components/products/StarRating";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
import { Button } from "@/components/ui/Button";
import { RateNote } from "@/components/ui/RateNote";
import { serverFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { faDigits, formatToman } from "@/lib/format";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { Landing, Rate } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const landing = await serverFetch<Landing>(`/products/${slug}/landing`);
  if (!landing) return { title: "محصول پیدا نشد" };
  const { product } = landing;
  const title = `خرید اکانت ${product.name} با تحویل آنی`;
  const description = `خرید اکانت ${product.name} با تحویل آنی، دریافت خودکار کد ورود و گارانتی تعویض. ${product.tagline}`;
  return {
    title,
    description,
    alternates: { canonical: `/buy/${product.slug}` },
    openGraph: { title: `${title} | هوش کارت`, description, type: "website", locale: "fa_IR" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function BuyLandingPage({ params }: Props) {
  const { slug } = await params;
  const [landing, user, rate] = await Promise.all([
    serverFetch<Landing>(`/products/${slug}/landing`),
    getCurrentUser(),
    serverFetch<Rate>("/rates"),
  ]);
  if (!landing) notFound();

  const { product, faqs, comparisons, posts } = landing;
  const accent = product.accent || "#7DD3FC";
  const initial = (product.brand || product.name).trim().slice(0, 1).toUpperCase();

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      brand: { "@type": "Brand", name: product.brand },
      url: `${siteUrl()}/buy/${product.slug}`,
      offers: product.plans.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: plan.price_irr,
        priceCurrency: "IRR",
        availability: plan.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: `${siteUrl()}/buy/${product.slug}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    breadcrumbLd([
      { name: "خانه", path: "/" },
      { name: "محصولات", path: "/products" },
      { name: `خرید ${product.name}`, path: `/buy/${product.slug}` },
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
        <Link href="/products" className="cursor-pointer transition-colors hover:text-ink">
          محصولات
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">خرید {product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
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
                <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/25 bg-mint/10 px-2.5 py-1 text-[11px] font-medium leading-none text-mint">
                  <span className="size-1.5 rounded-full bg-mint" aria-hidden />
                  {product.stock > 0 ? `${faDigits(product.stock)} اکانت آماده تحویل` : "موجودی تمام شده"}
                </span>
              </div>

              <p className="mt-6 text-[12px] font-medium" style={{ color: accent }}>
                {product.brand}
              </p>
              <h1 className="mt-1 text-3xl font-bold leading-[1.5] tracking-tight text-balance sm:text-4xl">
                خرید اکانت {product.name} با تحویل آنی
              </h1>
              <p className="mt-3 text-base leading-8 text-ink-muted">{product.tagline}</p>
              {product.rating_count > 0 ? (
                <Link
                  href={`/products/${product.slug}#reviews`}
                  className="mt-3 inline-flex cursor-pointer items-center gap-2 transition-opacity hover:opacity-80"
                >
                  <StarRating value={product.rating_average} size={15} showValue count={product.rating_count} />
                </Link>
              ) : null}
              <p className="mt-4 text-sm leading-8 text-ink-muted">{product.description}</p>

              {product.features.length > 0 ? (
                <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                  {product.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface-soft px-3.5 py-3 text-[13px] leading-6 text-ink"
                    >
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-mint/15 text-mint">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-7 grid gap-3 border-t border-line pt-6 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Zap className="mt-0.5 size-4 shrink-0 text-ice" aria-hidden />
                  <div>
                    <p className="text-[12.5px] font-medium text-ink">تحویل آنی</p>
                    <p className="mt-0.5 text-[11.5px] leading-6 text-ink-muted">بلافاصله پس از تأیید پرداخت</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-mint" aria-hidden />
                  <div>
                    <p className="text-[12.5px] font-medium text-ink">گارانتی تعویض</p>
                    <p className="mt-0.5 text-[11.5px] leading-6 text-ink-muted">در طول دوره اشتراک</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CreditCard className="mt-0.5 size-4 shrink-0 text-ice" aria-hidden />
                  <div>
                    <p className="text-[12.5px] font-medium text-ink">پرداخت آسان</p>
                    <p className="mt-0.5 text-[11.5px] leading-6 text-ink-muted">ریالی، کریپتو یا کیف پول</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="glass mt-4 rounded-[24px] p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Sparkles className="size-4 text-ice" aria-hidden />
              چرا خرید {product.name} از هوش کارت؟
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-[13px] font-medium text-ink">بدون کارت ارزی</p>
                <p className="mt-1 text-[12px] leading-6 text-ink-muted">پرداخت ریالی از درگاه زرین‌پال یا کریپتوی USDT/TON.</p>
              </div>
              <div>
                <p className="text-[13px] font-medium text-ink">کد ورود خودکار</p>
                <p className="mt-1 text-[12px] leading-6 text-ink-muted">کد ۶ رقمی 2FA را بدون انتظار از داشبورد بگیرید.</p>
              </div>
              <div>
                <p className="text-[13px] font-medium text-ink">پشتیبانی ۲۴/۷</p>
                <p className="mt-1 text-[12px] leading-6 text-ink-muted">پشتیبانی هوشمند و تیکت برای هر سؤال و مشکل.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <PlanPicker plans={product.plans} user={user} slug={product.slug} rate={rate} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-mint" aria-hidden />
              پرداخت امن · اطلاعات اکانت رمزنگاری‌شده
            </span>
            <Link href={`/products/${product.slug}`} className="cursor-pointer text-ice transition-colors hover:text-ice-strong">
              صفحه محصول
            </Link>
          </div>
          <p className="tabular mt-3 text-center text-[11.5px] text-ink-faint">
            قیمت پایه: از {formatToman(product.min_price_irr)} تومان
          </p>
          <div className="mt-2 flex justify-center">
            <RateNote rate={rate} />
          </div>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-bold tracking-tight text-ink">سوالات پرتکرار درباره خرید {product.name}</h2>
        <div className="mt-4">
          <FaqAccordion faqs={faqs} />
        </div>
      </section>

      {comparisons.length > 0 ? (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
              <Scale className="size-4 text-ice" aria-hidden />
              مقایسه {product.name} با سایر اکانت‌ها
            </h2>
            <Link href="/compare" className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-ice hover:text-ice-strong">
              همه مقایسه‌ها
              <ArrowLeft className="size-3.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {comparisons.map((item) => {
              const other = item.a.slug === product.slug ? item.b : item.a;
              return (
                <Link
                  key={item.slug}
                  href={`/compare/${item.slug}`}
                  className="glass glass-hover group flex items-center justify-between gap-3 rounded-[22px] p-5"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-ink">
                      {product.name} یا {other.name}؟
                    </p>
                    <p className="mt-1 text-[11.5px] text-ink-muted">مشاهده جدول مقایسه کامل</p>
                  </div>
                  <ArrowLeft className="size-4 shrink-0 text-ice transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {posts.length > 0 ? (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight text-ink">مقالات مرتبط با {product.name}</h2>
            <Link href="/blog" className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-ice hover:text-ice-strong">
              وبلاگ هوش کارت
              <ArrowLeft className="size-3.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="glass relative mt-12 overflow-hidden rounded-[28px] p-6 sm:p-8">
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-ice/15 opacity-40 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <Headset className="size-4 text-ice" aria-hidden />
              سوالی درباره {product.name} دارید؟
            </h2>
            <p className="mt-2 text-[13px] leading-7 text-ink-muted">
              پشتیبانی هوشمند هوش کارت ۲۴ ساعته پاسخ‌گوی شماست؛ از انتخاب پلن تا دریافت کد ورود.
            </p>
          </div>
          <Button href="/products" className="shrink-0">
            مشاهده همه محصولات
            <ArrowLeft className="size-4" aria-hidden />
          </Button>
        </div>
      </section>
    </div>
  );
}
