import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, CreditCard, KeyRound, RefreshCw, ShieldCheck, ShoppingBag, Zap } from "lucide-react";

import { BiDiText } from "@/components/ui/BiDi";
import { Button } from "@/components/ui/Button";
import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "راهنمای خرید و فعال‌سازی",
  description: "آموزش قدم‌به‌قدم خرید اکانت هوش مصنوعی، پرداخت ریالی/کریپتو، دریافت خودکار کد ورود (OTP) و تمدید اشتراک.",
  alternates: { canonical: "/guides" },
};

const steps = [
  {
    icon: ShoppingBag,
    title: "۱. انتخاب سرویس و پلن",
    text: "از صفحه محصولات یا مقایسه‌ها، ابزار مناسب (ChatGPT Plus، Claude Pro، Cursor Pro یا Perplexity Pro) و مدت اشتراک دلخواه را انتخاب کنید.",
  },
  {
    icon: CreditCard,
    title: "۲. پرداخت امن",
    text: "با کارت بانکی ایرانی (درگاه زرین‌پال)، رمزارز USDT/TON یا موجودی کیف پول پرداخت را انجام دهید. اکانت تا پایان پرداخت برای شما رزرو می‌شود.",
  },
  {
    icon: Zap,
    title: "۳. تحویل آنی در داشبورد",
    text: "به‌محض تأیید تراکنش، ایمیل و رمز اکانت در صفحه سفارش شما در وب‌سایت و ربات تلگرام ظاهر می‌شود.",
  },
  {
    icon: KeyRound,
    title: "۴. دریافت کد ورود (OTP)",
    text: "هنگام ورود در سایت سرویس، روی «دریافت کد ورود» در داشبورد کلیک کنید تا کد شش‌رقمی TOTP یا کد ایمیل فوراً نمایش داده شود.",
  },
  {
    icon: ShieldCheck,
    title: "۵. گارانتی تعویض",
    text: "اگر در طول دوره اشتراک مشکلی پیش آمد، بدون هزینه اضافی از داشبورد یا پشتیبانی درخواست تعویض ثبت کنید.",
  },
  {
    icon: RefreshCw,
    title: "۶. تمدید یک‌کلیکی",
    text: "سه روز قبل از انقضا یادآوری دریافت می‌کنید تا فقط با یک کلیک اشتراک خود را ادامه دهید.",
  },
];

export default function GuidesPage() {
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "راهنمای خرید", path: "/guides" },
  ]);

  return (
    <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">راهنمای خرید</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <p className="glass inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          شروع سریع
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          از انتخاب تا ورود، فقط در چند ثانیه
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          همه مراحل خرید، تحویل آنی، گرفتن کد دو مرحله‌ای (OTP) و تمدید در هوش کارت ساده و خودکار طراحی شده است.
        </p>
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {steps.map((step) => (
          <div key={step.title} className="surface glass-hover rounded-[28px] p-6">
            <span className="grid size-12 place-items-center rounded-[16px] bg-ice/12 text-ice">
              <step.icon className="size-5" aria-hidden />
            </span>
            <h2 className="mt-5 text-lg font-bold text-ink">{step.title}</h2>
            <p className="mt-2.5 text-[15px] leading-8 text-ink-muted">
              <BiDiText text={step.text} />
            </p>
          </div>
        ))}
      </div>

      <div className="glass-strong rim mt-14 flex flex-col items-start justify-between gap-5 rounded-[32px] p-7 sm:flex-row sm:items-center sm:p-10">
        <div>
          <h2 className="text-2xl font-extrabold text-ink">آماده خرید اولین اکانت هستید؟</h2>
          <p className="mt-2 text-[15px] text-ink-muted">
            موجودی انبار و قیمت روز را در کاتالوگ ببینید یا ابزارها را کنار هم مقایسه کنید.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button href="/products">مشاهده محصولات</Button>
          <Button href="/compare" variant="secondary">
            مقایسه اکانت‌ها
          </Button>
        </div>
      </div>
    </div>
  );
}
