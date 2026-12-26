import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

import { BrandMark } from "@/components/ui/BrandMark";

const rows = [
  {
    name: "ChatGPT Plus",
    brand: "OpenAI",
    slug: "chatgpt-plus",
    accent: "#10A37F",
    bestFor: "همه‌کاره، تصویر، صوت و تحلیل داده",
    writing: "عالی",
    coding: "بسیار خوب",
    search: "خوب",
  },
  {
    name: "Claude Pro",
    brand: "Anthropic",
    slug: "claude-pro",
    accent: "#D97757",
    bestFor: "نویسندگی حرفه‌ای و درک اسناد طولانی",
    writing: "فوق‌العاده",
    coding: "فوق‌العاده",
    search: "خوب",
  },
  {
    name: "Cursor Pro",
    brand: "Anysphere",
    slug: "cursor-pro",
    accent: "#7C3AED",
    bestFor: "برنامه‌نویسی داخل ادیتور با Agent",
    writing: "متوسط",
    coding: "بهترین گزینه",
    search: "محدود",
  },
  {
    name: "Perplexity Pro",
    brand: "Perplexity",
    slug: "perplexity-pro",
    accent: "#22B8CF",
    bestFor: "جستجوی مستند وب و پژوهش سریع",
    writing: "خوب",
    coding: "خوب",
    search: "بهترین گزینه",
  },
];

export function QuickCompareSection() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ice">مقایسه سریع</p>
          <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">
            همه اکانت‌ها در یک نگاه
          </h2>
        </div>
        <Link
          href="/compare"
          className="glass press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink"
        >
          مقایسه تخصصی‌تر
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="glass mt-7 overflow-x-auto rounded-[28px]">
        <table className="w-full min-w-[640px] text-right text-sm">
          <thead className="border-b border-[var(--separator)] bg-[var(--surface-2)] text-ink-muted">
            <tr>
              <th className="px-5 py-4 font-semibold">سرویس</th>
              <th className="px-5 py-4 font-semibold">بهترین کاربرد</th>
              <th className="px-5 py-4 font-semibold">نویسندگی</th>
              <th className="px-5 py-4 font-semibold">برنامه‌نویسی</th>
              <th className="px-5 py-4 font-semibold">تحقیق و وب</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--separator)]">
            {rows.map((row) => (
              <tr key={row.slug} className="transition-colors hover:bg-[var(--surface-2)]">
                <td className="px-5 py-4">
                  <Link href={`/products/${row.slug}`} className="inline-flex items-center gap-3 font-bold text-ink hover:text-ice">
                    <span
                      className="grid size-9 place-items-center rounded-[12px]"
                      style={{ background: `color-mix(in srgb, ${row.accent} 16%, transparent)` }}
                    >
                      <BrandMark brand={row.brand} accent={row.accent} className="size-5" />
                    </span>
                    <span className="ltr-isolate">{row.name}</span>
                  </Link>
                </td>
                <td className="px-5 py-4 text-ink-muted">{row.bestFor}</td>
                <td className="px-5 py-4 text-ink">{row.writing}</td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-1 text-ink">
                    {row.coding === "بهترین گزینه" ? <Check className="size-3.5 text-mint" aria-hidden /> : null}
                    {row.coding}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-1 text-ink">
                    {row.search === "بهترین گزینه" ? <Check className="size-3.5 text-mint" aria-hidden /> : null}
                    {row.search}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
