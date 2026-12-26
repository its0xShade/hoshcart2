import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Check, ChevronLeft, Headset, Receipt, ShieldCheck, Users } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "خرید سازمانی و تیمی",
  description: "تأمین اکانت‌های هوش مصنوعی برای شرکت‌ها، استارتاپ‌ها و تیم‌های برنامه‌نویسی با تخفیف پلکانی و پشتیبانی اختصاصی.",
  alternates: { canonical: "/teams" },
};

export default function TeamsPage() {
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "خرید سازمانی", path: "/teams" },
  ]);

  return (
    <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">خرید سازمانی</span>
      </nav>

      <header className="glass-strong rim mt-6 rounded-[32px] p-7 sm:p-10 lg:p-12">
        <p className="inline-flex items-center gap-2 rounded-full bg-ice/12 px-3.5 py-1.5 text-xs font-semibold text-ice">
          <Building2 className="size-3.5" aria-hidden />
          ویژه تیم‌ها و شرکت‌ها
        </p>
        <h1 className="mt-5 max-w-3xl text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          ابزارهای هوش مصنوعی را برای کل تیم خود یکجا فعال کنید
        </h1>
        <p className="mt-4 max-w-[60ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          برای تیم‌های ۵ نفر به بالا، امکان تأمین عمده ChatGPT Plus، Claude Pro، Cursor Pro و Perplexity Pro با تخفیف
          پلکانی، تمدید هم‌زمان و پشتیبانی اختصاصی فراهم است.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button href="/dashboard/support" size="lg">
            <Headset className="size-4" aria-hidden />
            درخواست مشاوره و پیش‌فاکتور
          </Button>
          <Button href="/products" variant="secondary" size="lg">
            مشاهده محصولات
          </Button>
        </div>
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          {
            icon: Users,
            title: "تخفیف پلکانی تیمی",
            text: "هرچه تعداد اکانت‌های تیم بیشتر باشد، قیمت نهایی هر اشتراک به‌صرفه‌تر محاسبه می‌شود.",
          },
          {
            icon: Receipt,
            title: "پرداخت ریالی یا کریپتو",
            text: "تسویه یکجا از طریق درگاه بانکی، کیف پول سازمانی یا USDT بدون نیاز به کارت بین‌المللی.",
          },
          {
            icon: ShieldCheck,
            title: "گارانتی و جایگزینی سریع",
            text: "اولویت بالا در پشتیبانی و تعویض فوری اکانت در صورت بروز هرگونه اختلال برای اعضای تیم.",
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

      <section className="surface mt-10 rounded-[28px] p-7 sm:p-9">
        <h2 className="text-xl font-extrabold text-ink">مزایای پنل تیمی هوش کارت</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            "تحویل آنی و یکجای اطلاعات اکانت‌ها",
            "یادآوری خودکار و تمدید هم‌زمان کل تیم",
            "پشتیبانی ۲۴ ساعته با اولویت سازمانی",
            "امکان دریافت کد ورود ۲FA به‌صورت خودکار",
          ].map((perk) => (
            <li key={perk} className="flex items-center gap-2.5 text-[15px] text-ink">
              <Check className="size-4 shrink-0 text-mint" strokeWidth={2.5} aria-hidden />
              {perk}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
