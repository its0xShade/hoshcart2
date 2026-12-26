import Link from "next/link";
import { ShieldCheck, Zap, Headset } from "lucide-react";

import { Logo } from "@/components/ui/Logo";

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-sm text-sm leading-7 text-ink-muted">
              هوش کارت، فروشگاه تمام‌خودکار اکانت‌های هوش مصنوعی؛ تحویل آنی، دریافت کد ورود بدون انتظار و پشتیبانی
              ۲۴ ساعته.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-soft px-3 py-1.5 text-[11px] text-ink-muted">
                <Zap className="size-3.5 text-ice" aria-hidden /> تحویل آنی
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-soft px-3 py-1.5 text-[11px] text-ink-muted">
                <ShieldCheck className="size-3.5 text-mint" aria-hidden /> گارانتی تعویض
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-soft px-3 py-1.5 text-[11px] text-ink-muted">
                <Headset className="size-3.5 text-ice" aria-hidden /> پشتیبانی ۲۴/۷
              </span>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-[13px] font-semibold text-ink">دسترسی سریع</h3>
            <ul className="space-y-3 text-sm text-ink-muted">
              <li>
                <Link href="/products" className="cursor-pointer transition-colors hover:text-ink">
                  محصولات
                </Link>
              </li>
              <li>
                <Link href="/compare" className="cursor-pointer transition-colors hover:text-ink">
                  مقایسه اکانت‌ها
                </Link>
              </li>
              <li>
                <Link href="/blog" className="cursor-pointer transition-colors hover:text-ink">
                  وبلاگ هوش کارت
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="cursor-pointer transition-colors hover:text-ink">
                  داشبورد مشتری
                </Link>
              </li>
              <li>
                <Link href="/dashboard/support" className="cursor-pointer transition-colors hover:text-ink">
                  پشتیبانی هوشمند
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="cursor-pointer transition-colors hover:text-ink">
                  سوالات پرتکرار
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-[13px] font-semibold text-ink">اعتماد شما</h3>
            <ul className="space-y-3 text-sm leading-6 text-ink-muted">
              <li>پرداخت امن ریالی و کریپتو</li>
              <li>رمزنگاری AES-256-GCM اطلاعات اکانت‌ها</li>
              <li>گارانتی تعویض در طول دوره اشتراک</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-faint sm:flex-row">
          <p>© {new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date())} هوش کارت — تمامی حقوق محفوظ است.</p>
          <p className="ltr-isolate">HooshCard · Automated AI Account Marketplace</p>
        </div>
      </div>
    </footer>
  );
}
