import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ChevronLeft, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "شرایط گارانتی و تعویض",
  description: "قوانین شفاف گارانتی تعویض اکانت‌های هوش مصنوعی در هوش کارت؛ موارد تحت پوشش و نحوه ثبت درخواست.",
  alternates: { canonical: "/warranty" },
};

export default function WarrantyPage() {
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "شرایط گارانتی", path: "/warranty" },
  ]);

  return (
    <div className="mx-auto max-w-[960px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">شرایط گارانتی</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-mint/14 px-3.5 py-1.5 text-xs font-bold text-mint">
          <ShieldCheck className="size-4" aria-hidden />
          تعهد هوش کارت
        </span>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          گارانتی تعویض شفاف و بی‌دردسر
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          تمام اشتراک‌های هوش کارت در طول مدت ذکرشده در پلن، تحت پوشش گارانتی تعویض قرار دارند.
        </p>
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <section className="surface rounded-[28px] p-6 sm:p-7">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-mint">
            <CheckCircle2 className="size-5" aria-hidden />
            موارد تحت پوشش گارانتی
          </h2>
          <ul className="mt-4 space-y-3 text-[15px] leading-8 text-ink-muted">
            <li>• غیرفعال شدن اشتراک پولی پیش از پایان دوره خریداری‌شده.</li>
            <li>• عدم دسترسی به اکانت به دلیل نقص فنی از سمت ارائه‌دهنده.</li>
            <li>• جایگزینی اکانت با سرویس معادل روی همان سفارش در داشبورد.</li>
            <li>• حفظ مدت زمان باقی‌مانده از اشتراک روی اکانت جایگزین.</li>
          </ul>
        </section>

        <section className="surface rounded-[28px] p-6 sm:p-7">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-amber">
            <AlertCircle className="size-5" aria-hidden />
            موارد خارج از پوشش
          </h2>
          <ul className="mt-4 space-y-3 text-[15px] leading-8 text-ink-muted">
            <li>• تغییر ایمیل، رمز عبور یا تنظیمات امنیتی ۲FA اکانت.</li>
            <li>• اشتراک‌گذاری اطلاعات ورود با دیگران یا استفاده غیرمجاز.</li>
            <li>• استفاده برخلاف قوانین رسمی سرویس (مثلاً تولید محتوای ممنوعه).</li>
            <li>• اتمام مدت زمان اشتراک یا تمدید نکردن در موعد مقرر.</li>
          </ul>
        </section>
      </div>

      <section className="glass-strong rim mt-10 rounded-[28px] p-7 sm:p-9">
        <h2 className="text-xl font-extrabold text-ink">نحوه ثبت درخواست تعویض</h2>
        <p className="mt-3 max-w-[65ch] text-[15px] leading-8 text-ink-muted">
          وارد داشبورد شوید، سفارش مربوطه را باز کنید و از طریق بخش پشتیبانی شماره سفارش و شرح کوتاه مشکل را ارسال
          کنید. پس از بررسی سریع، اکانت جایگزین مستقیماً به همان سفارش متصل می‌شود.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/dashboard/orders">مشاهده سفارش‌های من</Button>
          <Button href="/dashboard/support" variant="secondary">
            ثبت درخواست در پشتیبانی
          </Button>
        </div>
      </section>
    </div>
  );
}
