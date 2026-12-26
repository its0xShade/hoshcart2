import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductCard } from "@/components/products/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import type { Product, Rate } from "@/lib/types";

export function CatalogSection({ products, rate = null }: { products: Product[]; rate?: Rate | null }) {
  return (
    <section id="catalog" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 py-14 sm:px-8 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ice">کاتالوگ</p>
          <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">اکانت‌های آماده تحویل</h2>
          <p className="mt-3 max-w-[46ch] text-[15px] leading-8 text-ink-muted">
            پلن مناسب را انتخاب کن؛ موجودی و قیمت همین لحظه از انبار خوانده می‌شود.
          </p>
        </div>
        <Link
          href="/products"
          className="glass press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink"
        >
          همه محصولات
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="surface mt-8 rounded-[28px] p-10 text-center text-[15px] text-ink-muted">
          محصولی برای نمایش وجود ندارد.
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product, index) => (
            <Reveal key={product.id} delay={index * 70}>
              <ProductCard product={product} rate={rate} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
