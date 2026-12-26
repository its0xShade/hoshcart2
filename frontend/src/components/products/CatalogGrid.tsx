"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

import { ProductCard } from "@/components/products/ProductCard";
import type { Product, Rate } from "@/lib/types";

type SortKey = "default" | "cheap" | "stock";

export function CatalogGrid({ products, rate = null }: { products: Product[]; rate?: Rate | null }) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("default");

  const brands = useMemo(() => {
    const unique = new Map<string, string>();
    products.forEach((p) => {
      if (p.brand) unique.set(p.brand, p.brand);
    });
    return Array.from(unique.values());
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesQuery = !q || p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
      const matchesBrand = brand === "all" || p.brand === brand;
      return matchesQuery && matchesBrand;
    });
    if (sort === "cheap") list = [...list].sort((a, b) => a.min_price_irr - b.min_price_irr);
    if (sort === "stock") list = [...list].sort((a, b) => b.stock - a.stock);
    return list;
  }, [products, query, brand, sort]);

  return (
    <div>
      <div className="glass flex flex-col gap-3 rounded-[20px] p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو در محصولات…"
            aria-label="جستجو در محصولات"
            className="h-11 w-full rounded-xl border border-line bg-surface-soft pr-10 pl-3 text-sm text-ink placeholder:text-ink-faint focus:border-ice/50 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-ink-faint" aria-hidden />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="مرتب‌سازی"
            className="h-11 cursor-pointer rounded-xl border border-line bg-surface-2 px-3 text-sm text-ink focus:border-ice/50 focus:outline-none"
          >
            <option value="default">پیشنهاد هوش کارت</option>
            <option value="cheap">ارزان‌ترین</option>
            <option value="stock">بیشترین موجودی</option>
          </select>
        </div>
      </div>

      {brands.length > 1 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBrand("all")}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[12px] transition-colors ${brand === "all" ? "border-ice/40 bg-ice/10 text-ice" : "border-line bg-surface-soft text-ink-muted hover:text-ink"}`}
          >
            همه
          </button>
          {brands.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setBrand(item)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[12px] transition-colors ${brand === item ? "border-ice/40 bg-ice/10 text-ice" : "border-line bg-surface-soft text-ink-muted hover:text-ink"}`}
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="glass mt-8 rounded-[24px] p-10 text-center">
          <p className="text-sm text-ink-muted">محصولی با این مشخصات پیدا نشد.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setBrand("all");
            }}
            className="mt-3 cursor-pointer text-sm text-ice hover:underline"
          >
            پاک کردن فیلترها
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} rate={rate} />
          ))}
        </div>
      )}
    </div>
  );
}
