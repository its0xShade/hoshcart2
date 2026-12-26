import Link from "next/link";

import { BrandMark } from "@/components/ui/BrandMark";
import type { Product } from "@/lib/types";

export function BrandMarquee({ products }: { products: Product[] }) {
  if (products.length === 0) return null;
  const items = products.length >= 5 ? products : [...products, ...products, ...products].slice(0, 6);
  const track = [...items, ...items];

  return (
    <section aria-label="سرویس‌های پشتیبانی‌شده" className="py-10 sm:py-12">
      <p className="text-center text-xs font-semibold tracking-wide text-ink-faint">سرویس‌های پشتیبانی‌شده</p>
      <div className="marquee mt-5" dir="ltr">
        <ul className="marquee-track gap-3">
          {track.map((product, index) => (
            <li key={`${product.id}-${index}`} className="shrink-0">
              <Link
                href={`/products/${product.slug}`}
                className="glass glass-hover flex items-center gap-2.5 rounded-full py-2 pe-5 ps-2.5"
              >
                <span
                  className="grid size-9 place-items-center rounded-full"
                  style={{ background: `color-mix(in srgb, ${product.accent} 16%, transparent)` }}
                >
                  <BrandMark brand={product.brand} accent={product.accent} className="size-5" />
                </span>
                <span className="ltr-isolate text-sm font-semibold text-ink">{product.brand}</span>
                <span className="text-xs text-ink-muted">{product.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
