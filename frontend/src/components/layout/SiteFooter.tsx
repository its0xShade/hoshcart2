import Link from "next/link";
import { CreditCard, Send, ShieldCheck, Sparkles, Tag, Wallet, Zap } from "lucide-react";

import { Logo } from "@/components/ui/Logo";

const paymentBadges = [
  { label: "زرین‌پال / شتاب", icon: CreditCard },
  { label: "۴ قسطه بدون ضامن", icon: Tag },
  { label: "USDT (TRC20)", icon: Zap },
  { label: "TON", icon: Sparkles },
  { label: "کیف پول هوش‌کارت", icon: Wallet },
];

const shopLinks = [
  { href: "/products", label: "همه محصولات" },
  { href: "/deals", label: "پیشنهادهای ویژه" },
  { href: "/compare", label: "مقایسه اکانت‌ها" },
  { href: "/teams", label: "خرید سازمانی" },
];

const guideLinks = [
  { href: "/prompts", label: "پرامپت‌های آماده فارسی" },
  { href: "/guides", label: "راهنمای خرید و OTP" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/faq", label: "سوالات متداول" },
  { href: "/status", label: "وضعیت سرویس‌ها" },
];

const trustLinks = [
  { href: "/about", label: "درباره ما" },
  { href: "/contact", label: "تماس با ما" },
  { href: "/warranty", label: "شرایط گارانتی" },
  { href: "/terms", label: "قوانین استفاده" },
  { href: "/privacy", label: "حریم خصوصی" },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-[var(--separator)] pb-36 lg:pb-0">
      <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-md text-[15px] leading-8 text-ink-muted">
              هوش کارت فروشگاه اکانت‌های هوش مصنوعی است: تحویل آنی پس از تأیید پرداخت، دریافت کد ورود از داشبورد و
              گارانتی تعویض در طول اشتراک.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted">
                <Zap className="size-3.5 text-ice" aria-hidden />
                تحویل آنی
              </span>
              <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted">
                <ShieldCheck className="size-3.5 text-mint" aria-hidden />
                گارانتی تعویض
              </span>
              <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted">
                <Sparkles className="size-3.5 text-ice" aria-hidden />
                پشتیبانی ۲۴ ساعته
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-ink">فروشگاه</h3>
            <ul className="mt-3 space-y-0.5 text-[15px] text-ink-muted">
              {shopLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-10 items-center transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-ink">راهنما و آموزش</h3>
            <ul className="mt-3 space-y-0.5 text-[15px] text-ink-muted">
              {guideLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-10 items-center transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-ink">اعتماد و قوانین</h3>
            <ul className="mt-3 space-y-0.5 text-[15px] text-ink-muted">
              {trustLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-10 items-center transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="glass mt-10 flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold text-ink">روش‌های پرداخت امن و تحویل خودکار</p>
            <p className="mt-0.5 text-xs text-ink-faint">
              پشتیبانی ۲۴ ساعته · ضمانت تعویض در کل دوره اشتراک · بازگشت وجه تا ۲۴ ساعت در صورت عدم تحویل
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {paymentBadges.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-[11px] font-semibold text-ink-muted"
              >
                <item.icon className="size-3.5 text-ice" aria-hidden />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-[var(--separator)] pt-6 text-[13px] text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date())} هوش کارت. همه حقوق محفوظ است.
          </p>
          <p className="inline-flex items-center gap-2">
            <Send className="size-3.5" aria-hidden />
            ساخته‌شده برای دسترسی آسان به هوش مصنوعی
          </p>
        </div>
      </div>
    </footer>
  );
}
