import type { Metadata } from "next";
import Link from "next/link";
import { Activity, AlertTriangle, CheckCircle2, ChevronLeft, Database, KeyRound, ShieldCheck } from "lucide-react";

import { BrandMark } from "@/components/ui/BrandMark";
import { RateNote } from "@/components/ui/RateNote";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { faDigits } from "@/lib/format";
import { breadcrumbLd, jsonLd } from "@/lib/seo";
import type { Product, Rate } from "@/lib/types";

type HealthDeep = {
  status: "ok" | "degraded";
  checks: {
    database?: { ok: boolean };
    cache?: { ok: boolean; backend?: string };
    rates?: { ok: boolean; source?: string; stale?: boolean };
    payments?: { ok: boolean; mode?: string };
  };
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "وضعیت سرویس‌ها و موجودی زنده",
  description: "گزارش زنده وضعیت تحویل آنی، صندوق کد ورود OTP، نرخ ارز و موجودی انبار هوش کارت.",
  alternates: { canonical: "/status" },
};

export default async function StatusPage() {
  const [products, rate, health] = await Promise.all([
    serverFetch<Product[]>("/products"),
    serverFetch<Rate>("/rates"),
    serverFetch<HealthDeep>("/healthz/deep"),
  ]);
  const items = products ?? [];
  const totalStock = items.reduce((sum, p) => sum + p.stock, 0);
  const apiReachable = health !== null;
  const allOk = apiReachable && health.status === "ok";
  const dbOk = apiReachable && Boolean(health.checks.database?.ok);
  const cacheOk = apiReachable && Boolean(health.checks.cache?.ok);
  const payOk = apiReachable && Boolean(health.checks.payments?.ok);
  const payMode = health?.checks.payments?.mode === "mock" ? "آزمایشی" : payOk ? "فعال" : "اختلال";

  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "وضعیت سرویس‌ها", path: "/status" },
  ]);

  return (
    <div className="mx-auto max-w-[1040px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">وضعیت سرویس‌ها</span>
      </nav>

      <header className="glass-strong rim mt-6 flex flex-col gap-5 rounded-[32px] p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
        <div>
          <p
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              allOk ? "bg-mint/14 text-mint" : "bg-amber/14 text-amber"
            }`}
          >
            {allOk ? <CheckCircle2 className="size-4" aria-hidden /> : <AlertTriangle className="size-4" aria-hidden />}
            {allOk ? "همه سیستم‌ها فعال و عملیاتی" : apiReachable ? "برخی سرویس‌ها نیاز به بررسی دارند" : "ارتباط با سرور برقرار نشد"}
          </p>
          <h1 className="mt-4 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
            وضعیت زنده سرویس‌ها
          </h1>
          <p className="mt-2 text-[15px] text-ink-muted">
            موجودی انبار و زیرساخت تحویل آنی به‌صورت مستقیم از سرور خوانده می‌شود.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <RateNote rate={rate} />
          <span className="text-xs text-ink-faint">کل موجودی آماده تحویل: {faDigits(totalStock)} اکانت</span>
        </div>
      </header>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Activity, label: "پایگاه داده و تحویل آنی", ok: dbOk, status: dbOk ? "فعال" : "اختلال" },
          { icon: KeyRound, label: "کش و سرویس OTP", ok: cacheOk, status: cacheOk ? "فعال" : "اختلال" },
          { icon: Database, label: "درگاه پرداخت و کیف پول", ok: payOk, status: payMode },
        ].map((sys) => (
          <div key={sys.label} className="surface flex items-center justify-between gap-3 rounded-[22px] p-5">
            <span className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-[13px] bg-ice/10 text-ice">
                <sys.icon className="size-[18px]" aria-hidden />
              </span>
              <span className="text-sm font-bold text-ink">{sys.label}</span>
            </span>
            <StatusPill tone={sys.ok ? "mint" : "rose"} dot>
              {sys.status}
            </StatusPill>
          </div>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold text-ink">موجودی لحظه‌ای محصولات</h2>
        <div className="glass mt-4 overflow-hidden rounded-[28px]">
          {items.map((product, index) => {
            const ok = product.stock > 0;
            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className={`flex min-h-16 items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--surface-2)] ${
                  index > 0 ? "border-t border-[var(--separator)]" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-10 place-items-center rounded-[13px]"
                    style={{ background: `color-mix(in srgb, ${product.accent} 15%, transparent)` }}
                  >
                    <BrandMark brand={product.brand} accent={product.accent} className="size-5" />
                  </span>
                  <div>
                    <p className="font-bold text-ink">{product.name}</p>
                    <p className="ltr-isolate text-right text-xs text-ink-faint">{product.brand}</p>
                  </div>
                </div>
                <StatusPill tone={ok ? "mint" : "amber"} dot>
                  {ok ? `${faDigits(product.stock)} موجود` : "در حال شارژ انبار"}
                </StatusPill>
              </Link>
            );
          })}
        </div>
      </section>

      <p className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-ink-faint">
        <ShieldCheck className="size-4 text-mint" aria-hidden />
        تمامی خریدها دارای گارانتی تعویض در طول اشتراک هستند.
      </p>
    </div>
  );
}
