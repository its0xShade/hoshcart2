import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, LockKeyhole } from "lucide-react";

import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "سیاست حریم خصوصی",
  description: "چگونه هوش کارت از اطلاعات حساب کاربری، سفارش‌ها و داده‌های پرداخت شما محافظت می‌کند.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    title: "۱. اطلاعاتی که جمع‌آوری می‌کنیم",
    body: "فقط حداقل اطلاعات لازم برای ارائه سرویس (مانند ایمیل، نام اختیاری، شناسه تلگرام در صورت اتصال، تاریخچه سفارش‌ها و تیکت‌های پشتیبانی) ذخیره می‌شود.",
  },
  {
    title: "۲. نحوه محافظت از اطلاعات",
    body: "رمز عبور کاربران به‌صورت هش‌شده ذخیره می‌شود و اطلاعات ورود اکانت‌های تحویل‌شده فقط برای مالک همان سفارش در داشبورد امن نمایش داده می‌شود.",
  },
  {
    title: "۳. عدم اشتراک‌گذاری با اشخاص ثالث",
    body: "هوش کارت اطلاعات کاربران را نمی‌فروشد و تنها برای پردازش پرداخت (درگاه رسمی) یا ارسال اعلان‌های مورد درخواست کاربر از سرویس‌های مجاز استفاده می‌کند.",
  },
  {
    title: "۴. کوکی‌ها و تنظیمات مرورگر",
    body: "از کوکی‌های ضروری برای حفظ نشست ورود و از حافظه محلی مرورگر صرفاً برای ذخیره تم نمایش (روشن/تاریک) و انتخاب پلن استفاده می‌شود.",
  },
  {
    title: "۵. درخواست حذف یا بررسی اطلاعات",
    body: "در هر زمان می‌توانید از طریق تیکت پشتیبانی درخواست بررسی یا حذف اطلاعات حساب کاربری خود را ثبت کنید.",
  },
];

export default function PrivacyPage() {
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "حریم خصوصی", path: "/privacy" },
  ]);

  return (
    <div className="mx-auto max-w-[860px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">حریم خصوصی</span>
      </nav>

      <header className="mt-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-ice/12 px-3.5 py-1.5 text-xs font-semibold text-ice">
          <LockKeyhole className="size-3.5" aria-hidden />
          امنیت و شفافیت
        </span>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          سیاست حریم خصوصی
        </h1>
        <p className="mt-4 text-[15px] leading-8 text-ink-muted">
          احترام به حریم خصوصی شما و حفاظت از اطلاعات حساب، اصل اول هوش کارت است.
        </p>
      </header>

      <div className="glass mt-8 space-y-6 rounded-[30px] p-6 sm:p-9">
        {sections.map((sec) => (
          <section key={sec.title}>
            <h2 className="text-lg font-bold text-ink">{sec.title}</h2>
            <p className="mt-2 text-[15px] leading-8 text-ink-muted">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
