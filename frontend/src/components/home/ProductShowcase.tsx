import { ArrowLeft } from "lucide-react";

import { ProductCard } from "@/components/products/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import type { Product } from "@/lib/types";

export function ProductShowcase({ products }: { products: Product[] }) {
  return (
    <section id="catalog" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:py-24">
      <Reveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] font-medium text-ice">محصولات</p>
          <h2 className="text-balance mt-2 text-3xl font-bold tracking-tight sm:text-4xl">اکانت‌هایی که همین امروز تحویل می‌گیری</h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-ink-muted">
            هر پلن با گارانتی تعویض و پشتیبانی هوشمند ارائه می‌شود. موجودی به‌صورت لحظه‌ای به‌روزرسانی می‌شود.
          </p>
        </div>
        <a
          href="/products"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
        >
          مشاهده همه محصولات
          <ArrowLeft className="size-4" aria-hidden />
        </a>
      </Reveal>

      {products.length === 0 ? (
        <div className="glass mt-10 rounded-[24px] p-10 text-center text-sm text-ink-muted">
          هنوز محصولی ثبت نشده است. به‌زودی کاتالوگ تکمیل می‌شود.
        </div>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product, index) => (
            <Reveal key={product.id} delay={index * 0.06}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
