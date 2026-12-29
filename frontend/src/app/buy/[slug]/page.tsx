import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, CreditCard, Headset, KeyRound, ShieldCheck, Zap } from "lucide-react";

import { PostCard } from "@/components/blog/PostCard";
import { MobileBuyBar } from "@/components/products/MobileBuyBar";
import { PlanPicker } from "@/components/products/PlanPicker";
import { StarRating } from "@/components/products/StarRating";
import { FaqAccordion } from "@/components/seo/FaqAccordion";
import { Latin } from "@/components/ui/BiDi";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { RateNote } from "@/components/ui/RateNote";
import { StatusPill } from "@/components/ui/StatusPill";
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
        <span className="text-ink-muted">خرید {product.name}</span>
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

          <h1 className="mt-4 text-[length:var(--text-display-s)] font-extrabold leading-[1.3] text-ink">
            خرید اکانت <Latin>{product.name}</Latin> با تحویل آنی
          </h1>
          <p className="mt-4 max-w-[52ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
            {product.tagline}
          </p>
          {product.rating_count > 0 ? (
            <Link
              href={`/products/${product.slug}#reviews`}
              className="mt-4 inline-flex items-center gap-2 transition-opacity hover:opacity-80"
            >
              <StarRating value={product.rating_average} size={16} showValue count={product.rating_count} />
            </Link>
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

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Zap, title: "تحویل آنی", text: "بلافاصله پس از تأیید پرداخت" },
              { icon: ShieldCheck, title: "گارانتی تعویض", text: "در طول دوره اشتراک" },
              { icon: CreditCard, title: "پرداخت آسان", text: "ریالی، کریپتو یا کیف پول" },
            ].map((item) => (
              <div key={item.title} className="surface flex items-start gap-3 rounded-[22px] p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-ice/10 text-ice">
                  <item.icon className="size-[18px]" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-6 text-ink-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">
              چرا خرید <Latin>{product.name}</Latin> از هوش کارت
            </h2>
            <div className="mt-6 space-y-2">
              {[
                {
                  icon: CreditCard,
                  title: "بدون کارت ارزی",
                  text: "پرداخت ریالی از درگاه زرین‌پال یا کریپتوی USDT و TON.",
                },
                {
                  icon: KeyRound,
                  title: "کد ورود خودکار",
                  text: "کد شش‌رقمی 2FA را بدون انتظار از داشبورد بگیرید.",
                },
                {
                  icon: Headset,
                  title: "پشتیبانی ۲۴ ساعته",
                  text: "پشتیبانی هوشمند و تیکت برای هر سؤال و مشکل.",
                },
              ].map((item) => (
                <div key={item.title} className="glass flex items-start gap-3.5 rounded-[20px] p-4 sm:p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-ice/10 text-ice">
                    <item.icon className="size-[18px]" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-ink">{item.title}</h3>
                    <p className="mt-1 text-sm leading-7 text-ink-muted">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <PlanPicker
            plans={product.plans}
            user={user}
            slug={product.slug}
            rate={rate}
            productMeta={{ name: product.name, brand: product.brand, accent: product.accent }}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="size-4 text-mint" aria-hidden />
              پرداخت امن، اطلاعات اکانت فقط برای شما
            </span>
            <Link href={`/products/${product.slug}`} className="inline-flex h-9 items-center font-semibold text-ice">
              صفحه محصول
            </Link>
          </div>
          <p className="tabular mt-2 text-center text-xs text-ink-faint">
            قیمت پایه: از {formatToman(product.min_price_irr)} تومان
          </p>
          <div className="mt-2 flex justify-center">
            <RateNote rate={rate} />
          </div>
        </div>
      </div>

      <section className="mt-16 border-t border-[var(--separator)] pt-10">
        <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">
          سوالات پرتکرار درباره خرید <Latin>{product.name}</Latin>
        </h2>
        <div className="mt-6">
          <FaqAccordion faqs={faqs} />
        </div>
      </section>

      {comparisons.length > 0 ? (
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">مقایسه با سایر اکانت‌ها</h2>
            <Link href="/compare" className="inline-flex h-11 items-center text-sm font-semibold text-ice">
              همه مقایسه‌ها
            </Link>
          </div>
          <div className="mt-5 space-y-2">
            {comparisons.map((item) => {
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
        </section>
      ) : null}

      {posts.length > 0 ? (
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">
              مقالات مرتبط با <Latin>{product.name}</Latin>
            </h2>
            <Link href="/blog" className="inline-flex h-11 items-center text-sm font-semibold text-ice">
              وبلاگ هوش کارت
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="glass-strong rim mt-16 rounded-[32px] p-7 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">
              سوالی درباره <Latin>{product.name}</Latin> دارید؟
            </h2>
            <p className="mt-3 max-w-[52ch] text-[15px] leading-8 text-ink-muted">
              پشتیبانی هوش کارت ۲۴ ساعته پاسخ‌گوی شماست؛ از انتخاب پلن تا دریافت کد ورود.
            </p>
          </div>
          <Button href="/dashboard/support" className="shrink-0">
            <Headset className="size-4" aria-hidden />
            گفتگو با پشتیبانی
          </Button>
        </div>
      </section>

      <MobileBuyBar priceIrr={product.min_price_irr} />
    </div>
  );
}
