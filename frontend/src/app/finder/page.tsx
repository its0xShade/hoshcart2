import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Sparkles } from "lucide-react";

import { FinderQuiz } from "@/components/finder/FinderQuiz";
import { serverFetch } from "@/lib/api";
import { breadcrumbLd, jsonLd } from "@/lib/seo";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "راهنمای انتخاب هوشمند اکانت",
  description: "با پاسخ به ۳ سوال کوتاه، بهترین اکانت هوش مصنوعی متناسب با کار و بودجه خود را پیدا کنید.",
  alternates: { canonical: "/finder" },
};

export default async function FinderPage() {
  const products = (await serverFetch<Product[]>("/products")) ?? [];
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "انتخاب هوشمند اکانت", path: "/finder" },
  ]);

  return (
    <div className="mx-auto max-w-[960px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">انتخاب هوشمند</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <p className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ice">
          <Sparkles className="size-3.5" aria-hidden />
          انتخاب سریع در ۲۰ ثانیه
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          کدام هوش مصنوعی مناسب کار شماست؟
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          به ۳ سوال کوتاه پاسخ دهید تا مناسب‌ترین اکانت با توجه به نیاز و بودجه‌تان پیشنهاد شود.
        </p>
      </header>

      <div className="mt-8">
        <FinderQuiz products={products} />
      </div>
    </div>
  );
}
