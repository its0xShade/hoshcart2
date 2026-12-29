import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "سبد خرید",
  description: "بازبینی اقلام انتخابی و تکمیل خرید آنی اکانت‌های هوش مصنوعی در هوش کارت.",
  alternates: { canonical: "/cart" },
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">سبد خرید</span>
      </nav>

      <header className="mt-4">
        <h1 className="text-[length:var(--text-display-s)] font-extrabold leading-[1.25] text-ink">سبد خرید</h1>
        <p className="mt-2 text-[15px] text-ink-muted">
          پلن‌های انتخابی شما با قیمت زنده و وضعیت موجودی محاسبه می‌شوند.
        </p>
      </header>

      <CartView />
    </div>
  );
}
