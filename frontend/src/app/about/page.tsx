import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Headset, KeyRound, ShieldCheck, Sparkles, Zap } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "درباره ما",
  description: "داستان هوش کارت؛ دسترسی سریع، مطمئن و بدون دردسر به ابزارهای هوش مصنوعی برای کاربران فارسی‌زبان.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "درباره ما", path: "/about" },
  ]);

  return (
    <div className="mx-auto max-w-[1060px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">درباره ما</span>
      </nav>

      <header className="glass-strong rim mt-6 rounded-[32px] p-7 sm:p-10 lg:p-12">
        <p className="inline-flex items-center gap-2 rounded-full bg-ice/12 px-3.5 py-1.5 text-xs font-semibold text-ice">
          <Sparkles className="size-3.5" aria-hidden />
          داستان هوش کارت
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          دسترسی به بهترین هوش مصنوعی‌های دنیا، بدون مانع
        </h1>
        <p className="mt-5 max-w-[64ch] text-[length:var(--text-lead)] leading-[1.95] text-ink-muted">
          هوش کارت با یک هدف ساده ساخته شد: حذف انتظارهای طولانی، نداشتن کارت ارزی و استرس از کار افتادن اکانت‌ها.
          اینجا همه‌چیز از خرید و تحویل تا دریافت کد دو مرحله‌ای (OTP) و تمدید، خودکار و شفاف است.
        </p>
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {[
          {
            icon: Zap,
            title: "سرعت و خودکارسازی واقعی",
            text: "بلافاصله پس از پرداخت، اکانت در داشبورد و ربات تلگرام تحویل داده می‌شود — بدون انتظار برای ادمین.",
          },
          {
            icon: KeyRound,
            title: "صندوق کد ورود (OTP Vault)",
            text: "کدهای ورود دو مرحله‌ای را هر ساعت از شبانه‌روز با یک کلیک و تایمر زنده از داشبورد بگیرید.",
          },
          {
            icon: ShieldCheck,
            title: "شفافیت و گارانتی تعویض",
            text: "قیمت تومانی و معادل دلاری به‌روز نمایش داده می‌شود و تمام پلن‌ها گارانتی تعویض در طول دوره دارند.",
          },
          {
            icon: Headset,
            title: "پشتیبانی هوشمند + انسانی",
            text: "هوشیار (دستیار هوشمند) و تیم پشتیبانی انسانی هوش کارت همیشه آماده پاسخ‌گویی به شما هستند.",
          },
        ].map((item) => (
          <div key={item.title} className="surface rounded-[28px] p-6">
            <span className="grid size-12 place-items-center rounded-[16px] bg-ice/12 text-ice">
              <item.icon className="size-5" aria-hidden />
            </span>
            <h2 className="mt-5 text-lg font-bold text-ink">{item.title}</h2>
            <p className="mt-2 text-[15px] leading-8 text-ink-muted">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
        <Button href="/products" size="lg">
          مشاهده محصولات
        </Button>
        <Button href="/contact" variant="secondary" size="lg">
          تماس با ما
        </Button>
      </div>
    </div>
  );
}
