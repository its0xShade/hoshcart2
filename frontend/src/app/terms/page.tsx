import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "قوانین و شرایط استفاده",
  description: "قوانین خرید، استفاده صحیح از اکانت‌ها، پرداخت، لغو سفارش و گارانتی در هوش کارت.",
  alternates: { canonical: "/terms" },
};

const sections = [
  {
    title: "۱. پذیرش قوانین",
    body: "استفاده از وب‌سایت، داشبورد و ربات تلگرام هوش کارت به منزله مطالعه و پذیرش کامل این شرایط است. این قوانین ممکن است برای بهبود کیفیت سرویس به‌روزرسانی شوند.",
  },
  {
    title: "۲. تحویل و مالکیت استفاده",
    body: "اکانت‌های تحویل‌شده برای استفاده شخصی خریدار در طول مدت اشتراک ارائه می‌شوند. هر اکانت فقط به یک سفارش اختصاص می‌یابد و در اختیار کاربر دیگری قرار نمی‌گیرد.",
  },
  {
    title: "۳. تعهدات کاربر",
    body: "کاربر متعهد می‌شود ایمیل، رمز عبور و تنظیمات امنیتی اکانت تحویل‌شده را تغییر ندهد، اطلاعات ورود را با دیگران به اشتراک نگذارد و از سرویس مطابق قوانین رسمی ارائه‌دهنده استفاده کند.",
  },
  {
    title: "۴. پرداخت و رزرو موجودی",
    body: "هنگام ثبت سفارش، یک اکانت به‌طور موقت برای شما رزرو می‌شود. پس از تأیید پرداخت (ریالی، کریپتو یا کیف پول)، تحویل به‌صورت آنی انجام می‌پذیرد.",
  },
  {
    title: "۵. گارانتی و تعویض",
    body: "شرایط دقیق گارانتی تعویض در صفحه شرایط گارانتی درج شده است. رعایت نکردن قوانین استفاده صحیح می‌تواند منجر به ابطال گارانتی شود.",
  },
];

export default function TermsPage() {
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "قوانین استفاده", path: "/terms" },
  ]);

  return (
    <div className="mx-auto max-w-[860px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">قوانین استفاده</span>
      </nav>

      <h1 className="mt-6 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
        قوانین و شرایط استفاده
      </h1>
      <p className="mt-4 text-[15px] leading-8 text-ink-muted">
        آخرین به‌روزرسانی: دی‌ماه ۱۴۰۵ · هوش کارت
      </p>

      <div className="glass mt-8 space-y-6 rounded-[30px] p-6 sm:p-9">
        {sections.map((sec) => (
          <section key={sec.title}>
            <h2 className="text-lg font-bold text-ink">{sec.title}</h2>
            <p className="mt-2 text-[15px] leading-8 text-ink-muted">{sec.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-6 text-sm text-ink-muted">
        همچنین مطالعه کنید:{" "}
        <Link href="/warranty" className="font-semibold text-ice hover:underline">
          شرایط گارانتی
        </Link>{" "}
        ·{" "}
        <Link href="/privacy" className="font-semibold text-ice hover:underline">
          حریم خصوصی
        </Link>
      </p>
    </div>
  );
}
