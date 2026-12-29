"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { ArrowLeft, Check, ShieldCheck, Zap } from "lucide-react";
import { useState } from "react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import type { Product, Rate } from "@/lib/types";

const LOCAL_COVERS = new Set(["chatgpt-plus", "claude-pro", "cursor-pro", "perplexity-pro"]);

const FALLBACK_ITEMS: Array<Pick<Product, "id" | "slug" | "name" | "brand" | "tagline" | "accent" | "min_price_irr" | "stock">> = [
  {
    id: "chatgpt-plus",
    slug: "chatgpt-plus",
    name: "ChatGPT Plus",
    brand: "OpenAI",
    tagline: "دسترسی کامل به جدیدترین مدل‌های OpenAI و تحلیل فایل",
    accent: "#10A37F",
    min_price_irr: 690000,
    stock: 10,
  },
  {
    id: "claude-pro",
    slug: "claude-pro",
    name: "Claude Pro",
    brand: "Anthropic",
    tagline: "دستیار حرفه‌ای نویسندگی، تحلیل اسناد و کدنویسی",
    accent: "#D97757",
    min_price_irr: 640000,
    stock: 8,
  },
  {
    id: "cursor-pro",
    slug: "cursor-pro",
    name: "Cursor Pro",
    brand: "Anysphere",
    tagline: "ادیتور کدنویسی هوشمند با Agent و Composer",
    accent: "#7C3AED",
    min_price_irr: 590000,
    stock: 12,
  },
  {
    id: "perplexity-pro",
    slug: "perplexity-pro",
    name: "Perplexity Pro",
    brand: "Perplexity",
    tagline: "موتور جستجوی هوش مصنوعی با پاسخ‌های مستند",
    accent: "#22B8CF",
    min_price_irr: 390000,
    stock: 6,
  },
];

export function HeroShowcase({ products, rate = null }: { products: Product[]; rate?: Rate | null }) {
  const list = products.length > 0 ? products.slice(0, 4) : FALLBACK_ITEMS;
  const [activeIndex, setActiveIndex] = useState(0);
  const current = list[activeIndex] ?? list[0];
  const coverSrc = LOCAL_COVERS.has(current.slug) ? `/products/${current.slug}.jpg` : null;

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      <div className="glass-strong rim overflow-hidden rounded-[34px] p-2.5 sm:p-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.slug}
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[26px]">
              {coverSrc ? (
                <Image
                  src={coverSrc}
                  alt={current.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 520px"
                  className="object-cover"
                />
              ) : (
                <div
                  className="h-full w-full"
                  style={{
                    background: `radial-gradient(120% 100% at 80% 20%, color-mix(in srgb, ${current.accent} 55%, transparent) 0%, transparent 62%), linear-gradient(145deg, #0a1020 0%, #151c33 100%)`,
                  }}
                />
              )}
              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0.16),rgba(0,0,0,0.48))]"
                aria-hidden
              />
              <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
                <span
                  className="grid size-24 place-items-center rounded-[30px] border border-white/30 bg-black/25 backdrop-blur-md"
                  style={{
                    boxShadow: `0 20px 56px -10px ${current.accent}, inset 0 1px 0 rgba(255,255,255,0.4)`,
                  }}
                >
                  <BrandMark
                    brand={current.brand}
                    accent="#ffffff"
                    className="size-12 drop-shadow-[0_4px_14px_rgba(255,255,255,0.35)]"
                  />
                </span>
              </div>
              <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                  <Zap className="size-3 text-[#64d2ff]" aria-hidden />
                  تحویل آنی
                </span>
                <StatusPill tone={current.stock > 0 ? "mint" : "muted"} dot>
                  {current.stock > 0 ? `${faDigits(current.stock)} موجود` : "ناموجود"}
                </StatusPill>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="ltr-isolate text-right text-xs font-semibold text-ink-faint">{current.brand}</p>
                  <h2 className="mt-0.5 text-2xl font-extrabold text-ink">{current.name}</h2>
                </div>
                <div className="text-left">
                  <p className="tabular text-xl font-extrabold text-ink">
                    {formatToman(current.min_price_irr)}
                    <span className="ms-1 text-xs font-medium text-ink-muted">تومان</span>
                  </p>
                  {rate ? (
                    <p className="tabular text-[11px] text-ink-faint">
                      ≈ {formatUsd(usdFromIrr(current.min_price_irr, rate.usd_toman))} دلار
                    </p>
                  ) : null}
                </div>
              </div>

              <p className="mt-2 line-clamp-2 text-sm leading-7 text-ink-muted">{current.tagline}</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-medium text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="size-3.5 text-mint" aria-hidden />
                    گارانتی تعویض
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Check className="size-3.5 text-ice" aria-hidden />
                    کد OTP خودکار
                  </span>
                </div>
                <Button href={`/products/${current.slug}`} size="sm">
                  خرید سریع
                  <ArrowLeft className="size-3.5" aria-hidden />
                </Button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2" role="tablist" aria-label="انتخاب سریع سرویس">
        {list.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveIndex(idx)}
              className={`press flex flex-col items-center gap-1.5 rounded-[18px] p-2.5 text-center transition-all ${
                active
                  ? "glass-strong border-[var(--accent)]/40 shadow-[0_8px_24px_-12px_rgba(0,113,227,0.45)]"
                  : "glass opacity-70 hover:opacity-100"
              }`}
            >
              <span
                className="grid size-8 place-items-center rounded-[10px]"
                style={{ background: `color-mix(in srgb, ${item.accent} 18%, transparent)` }}
              >
                <BrandMark brand={item.brand} accent={item.accent} className="size-4" />
              </span>
              <span className="ltr-isolate w-full truncate text-[11px] font-bold text-ink">
                {item.name.replace(" Pro", "").replace(" Plus", "")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
