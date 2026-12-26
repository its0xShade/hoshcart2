import type { Metadata } from "next";

import { CatalogGrid } from "@/components/products/CatalogGrid";
import { RateNote } from "@/components/ui/RateNote";
import { serverFetch } from "@/lib/api";
import type { Product, Rate } from "@/lib/types";

export const metadata: Metadata = {
  title: "محصولات",
  description: "کاتالوگ اکانت‌های هوش مصنوعی هوش کارت با تحویل آنی و گارانتی تعویض.",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const [products, rate] = await Promise.all([
    serverFetch<Product[]>("/products"),
    serverFetch<Rate>("/rates"),
  ]);
  const items = products ?? [];
  return (
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-10 sm:pt-36">
      <div className="max-w-2xl">
        <p className="text-[12px] font-medium text-ice">کاتالوگ هوش کارت</p>
        <h1 className="text-balance mt-2 text-3xl font-bold tracking-tight sm:text-4xl">اکانت موردنیازت را انتخاب کن</h1>
        <p className="mt-3 text-sm leading-7 text-ink-muted">
          همه اکانت‌ها با تحویل آنی، دریافت خودکار کد ورود و گارانتی تعویض ارائه می‌شوند. قیمت‌ها به تومان و معادل دلاری
          نمایش داده می‌شوند.
        </p>
        <RateNote rate={rate} className="mt-4" />
      </div>
      <div className="mt-8">
        <CatalogGrid products={items} rate={rate} />
      </div>
    </div>
  );
}
