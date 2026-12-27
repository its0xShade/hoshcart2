"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { ProductCard } from "@/components/products/ProductCard";
import { faDigits } from "@/lib/format";
import type { Product, Rate } from "@/lib/types";

type SortKey = "default" | "cheap" | "stock";

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function CatalogGrid({
  products,
  rate = null,
  initialQuery = "",
}: {
  products: Product[];
  rate?: Rate | null;
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [brand, setBrand] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("default");
  const [inStockOnly, setInStockOnly] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const brands = useMemo(() => {
    const unique = new Map<string, string>();
    products.forEach((p) => {
      if (p.brand) unique.set(p.brand, p.brand);
    });
    return Array.from(unique.values());
  }, [products]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const url = new URL(window.location.href);
      if (query.trim()) url.searchParams.set("q", query.trim());
      else url.searchParams.delete("q");
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const filtered = useMemo(() => {
    const q = normalize(deferredQuery);
    let list = products.filter((p) => {
      const haystack = normalize(`${p.name} ${p.tagline} ${p.brand}`);
      const matchesQuery = !q || haystack.includes(q);
      const matchesBrand = brand === "all" || p.brand === brand;
      const matchesStock = !inStockOnly || p.stock > 0;
      return matchesQuery && matchesBrand && matchesStock;
    });
    if (sort === "cheap") list = [...list].sort((a, b) => a.min_price_irr - b.min_price_irr);
    if (sort === "stock") list = [...list].sort((a, b) => b.stock - a.stock);
    return list;
  }, [products, deferredQuery, brand, sort, inStockOnly]);

  const hasFilters = Boolean(query.trim()) || brand !== "all" || inStockOnly;

  return (
    <div>
      <div className="glass flex flex-col gap-3 rounded-[24px] p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو در محصولات…"
            aria-label="جستجو در محصولات"
            className="field ps-11"
            style={{ paddingInlineStart: 44 }}
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="catalog-sort" className="sr-only">
            مرتب‌سازی
          </label>
          <div className="relative flex-1 sm:flex-none">
            <SlidersHorizontal
              className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-ink-faint"
              aria-hidden
            />
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="field h-12 w-full cursor-pointer appearance-none bg-none sm:w-52"
              style={{ paddingInlineStart: 38 }}
            >
              <option value="default">پیشنهاد هوش کارت</option>
              <option value="cheap">ارزان‌ترین</option>
              <option value="stock">بیشترین موجودی</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {brands.length > 1 ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر برند">
            {["all", ...brands].map((item) => {
              const active = brand === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setBrand(item)}
                  aria-pressed={active}
                  className={`press inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "bg-[var(--accent)] text-white shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                      : "glass text-ink-muted hover:text-ink"
                  }`}
                >
                  {item === "all" ? "همه" : item}
                </button>
              );
            })}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setInStockOnly((v) => !v)}
          aria-pressed={inStockOnly}
          className={`press ms-auto inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-all duration-200 ${
            inStockOnly ? "bg-mint/12 text-mint" : "glass text-ink-muted hover:text-ink"
          }`}
        >
          <span className={`size-2 rounded-full ${inStockOnly ? "bg-mint" : "bg-ink-faint"}`} aria-hidden />
          فقط موجود
        </button>
      </div>

      <p className="mt-6 text-sm text-ink-faint" aria-live="polite">
        {faDigits(filtered.length)} محصول
      </p>

      {filtered.length === 0 ? (
        <div className="surface mt-4 rounded-[28px] p-10 text-center">
          <p className="text-[15px] text-ink-muted">محصولی با این مشخصات پیدا نشد.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setBrand("all");
              setInStockOnly(false);
            }}
            className="mt-3 inline-flex h-11 items-center text-sm font-semibold text-ice"
          >
            پاک کردن فیلترها
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} rate={rate} />
          ))}
        </div>
      )}

      {hasFilters ? (
        <p className="mt-6 text-center text-xs text-ink-faint">
          فیلترها روی آدرس صفحه ذخیره می‌شوند تا بتوانی نتیجه را به اشتراک بگذاری.
        </p>
      ) : null}
    </div>
  );
}
