import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Headset } from "lucide-react";

import { FaqExplorer } from "@/components/faq/FaqExplorer";
import { Button } from "@/components/ui/Button";
import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "سوالات متداول",
  description: "پاسخ کامل به همه سوالات درباره خرید، پرداخت، تحویل آنی، کد ورود OTP، تمدید و گارانتی تعویض در هوش کارت.",
  alternates: { canonical: "/faq" },
};

const FAQ_ITEMS = [
  {
    category: "خرید و تحویل",
    q: "تحویل اکانت چقدر طول می‌کشد؟",
    a: "بلافاصله پس از تأیید پرداخت (ریالی، کریپتو یا کیف پول)، اطلاعات اکانت به‌صورت خودکار در داشبورد سفارش و ربات تلگرام نمایش داده می‌شود.",
  },
  {
    category: "خرید و تحویل",
    q: "اکانت‌ها شخصی هستند یا اشتراکی؟",
    a: "هر اکانت صرفاً برای سفارش شما رزرو و تحویل داده می‌شود و اطلاعات آن در اختیار هیچ کاربر دیگری قرار نمی‌گیرد.",
  },
  {
    category: "کد ورود (OTP)",
    q: "چطور کد شش‌رقمی ورود را دریافت کنم؟",
    a: "از داشبورد به بخش «سفارش‌های من» بروید، سفارش را باز کنید و روی دکمه «دریافت کد ورود» بزنید. کد TOTP یا آخرین کد ایمیل اکانت همراه با تایمر زنده نمایش داده می‌شود.",
  },
  {
    category: "کد ورود (OTP)",
    q: "اگر ساعت ۳ بامداد نیاز به کد ورود داشته باشم چه؟",
    a: "سیستم OTP Vault کاملاً خودکار و ۲۴/۷ فعال است و هیچ نیازی به منتظر ماندن برای پشتیبانی انسانی ندارد.",
  },
  {
    category: "پرداخت و کیف پول",
    q: "چه روش‌های پرداختی پشتیبانی می‌شود؟",
    a: "می‌توانید از طریق درگاه ریالی زرین‌پال، ارز دیجیتال USDT (شبکه TRC20) یا TON، و همچنین موجودی کیف پول داخلی هوش کارت پرداخت کنید.",
  },
  {
    category: "پرداخت و کیف پول",
    q: "آیا می‌توانم کیف پول را از قبل شارژ کنم؟",
    a: "بله، از بخش کیف پول در داشبورد می‌توانید موجودی اضافه کنید تا در خریدهای بعدی و تمدیدها بدون معطلی پرداخت انجام شود.",
  },
  {
    category: "گارانتی و تمدید",
    q: "گارانتی تعویض چه مواردی را پوشش می‌دهد؟",
    a: "در طول دوره اشتراک، اگر اکانت به دلیل نقص فنی از سمت سرویس از کار بیفتد، از صفحه سفارش یا پشتیبانی درخواست تعویض ثبت می‌کنید و اکانت جایگزین رایگان تحویل می‌گیرید.",
  },
  {
    category: "گارانتی و تمدید",
    q: "چطور اکانت را تمدید کنم؟",
    a: "سه روز قبل از انقضا یادآوری تمدید ارسال می‌شود. با یک کلیک از صفحه سفارش تمدید کنید تا دسترسی شما قطع نشود و گارانتی ادامه یابد.",
  },
  {
    category: "گارانتی و تمدید",
    q: "تغییر رمز یا اشتراک‌گذاری اکانت چه اثری دارد؟",
    a: "تغییر ایمیل/رمز عبور یا اشتراک‌گذاری اکانت با دیگران خارج از قوانین سرویس است و باعث ابطال گارانتی تعویض می‌شود.",
  },
  {
    category: "سفارش سازمانی",
    q: "آیا امکان خرید عمده برای تیم‌ها و شرکت‌ها وجود دارد؟",
    a: "بله، از صفحه «خرید سازمانی» می‌توانید تعداد اکانت و ابزار مورد نیاز تیم خود را ثبت کنید تا با تخفیف پلکانی و مدیریت متمرکز ارائه شود.",
  },
];

export default function FaqPage() {
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    breadcrumbLd([
      { name: "خانه", path: "/" },
      { name: "سوالات متداول", path: "/faq" },
    ]),
  ];

  return (
    <div className="mx-auto max-w-[960px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">سوالات متداول</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <p className="glass inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          مرکز راهنما
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          سوالات متداول
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          پاسخ شفاف به سوالات رایج درباره خرید، دریافت کد ورود، پرداخت و گارانتی تعویض.
        </p>
      </header>

      <div className="mt-10">
        <FaqExplorer items={FAQ_ITEMS} />
      </div>

      <section className="glass-strong rim mt-14 flex flex-col items-start justify-between gap-5 rounded-[30px] p-7 sm:flex-row sm:items-center sm:p-9">
        <div>
          <h2 className="text-xl font-extrabold text-ink">پاسخ سوالتان را پیدا نکردید؟</h2>
          <p className="mt-2 text-[15px] text-ink-muted">
            هوشیار (پشتیبان هوشمند) و تیم انسانی هوش کارت ۲۴ ساعته پاسخ‌گو هستند.
          </p>
        </div>
        <Button href="/dashboard/support" className="shrink-0">
          <Headset className="size-4" aria-hidden />
          گفتگو با پشتیبانی
        </Button>
      </section>
    </div>
  );
}
