import type { Metadata } from "next";

import { CatalogGrid } from "@/components/products/CatalogGrid";
import { RateNote } from "@/components/ui/RateNote";
import { serverFetch } from "@/lib/api";
import { faDigits } from "@/lib/format";
import type { Product, Rate } from "@/lib/types";

export const metadata: Metadata = {
  title: "محصولات",
  description: "کاتالوگ اکانت‌های هوش مصنوعی هوش کارت با تحویل آنی و گارانتی تعویض.",
  alternates: { canonical: "/products" },
};

export const revalidate = 60;

type Props = { searchParams: Promise<{ q?: string }> };

export default async function ProductsPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const [products, rate] = await Promise.all([
    serverFetch<Product[]>("/products", { revalidate: 60 }),
    serverFetch<Rate>("/rates", { revalidate: 60 }),
  ]);
  const items = products ?? [];
  const totalStock = items.reduce((sum, item) => sum + item.stock, 0);

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <header className="max-w-3xl">
        <p className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          کاتالوگ
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.25] text-ink">
          کاتالوگ اکانت‌ها
        </h1>
        <p className="mt-4 max-w-[46ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          پلن را انتخاب کن، پرداخت کن، همان لحظه تحویل بگیر.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] text-ink-muted">
            <span className="tabular font-bold text-ink">{faDigits(totalStock)}</span> اکانت آماده تحویل
          </span>
          <span className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] text-ink-muted">
            <span className="tabular font-bold text-ink">{faDigits(items.length)}</span> سرویس
          </span>
          <RateNote rate={rate} />
        </div>
      </header>

      <div className="mt-10">
        <CatalogGrid products={items} rate={rate} initialQuery={q ?? ""} />
      </div>
    </div>
  );
}
