"use client";

import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

type FaqItem = { category: string; q: string; a: string };

export function FaqExplorer({ items }: { items: FaqItem[] }) {
  const categories = useMemo(
    () => ["همه", ...Array.from(new Set(items.map((item) => item.category)))],
    [items],
  );
  const [category, setCategory] = useState("همه");
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(items[0]?.q ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const catOk = category === "همه" || item.category === category;
      const qOk = !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [items, category, query]);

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
            placeholder="جستجو در سوالات…"
            aria-label="جستجو در سوالات متداول"
            className="field"
            style={{ paddingInlineStart: 44 }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="دسته‌بندی سوالات">
        {categories.map((item) => {
          const active = item === category;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={active}
              className={`press inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-all ${
                active
                  ? "bg-[var(--accent)] text-white shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                  : "glass text-ink-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="surface mt-6 rounded-[28px] p-10 text-center text-[15px] text-ink-muted">
          سوالی با این عبارت پیدا نشد. می‌توانید از پشتیبانی ۲۴ ساعته بپرسید.
        </div>
      ) : (
        <div className="glass mt-6 overflow-hidden rounded-[28px] px-5 sm:px-7">
          {filtered.map((item, index) => {
            const isOpen = openKey === item.q;
            return (
              <div key={item.q} className={index > 0 ? "border-t border-[var(--separator)]" : ""}>
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpenKey(isOpen ? null : item.q)}
                    aria-expanded={isOpen}
                    className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-right"
                  >
                    <span className="flex flex-col items-start gap-1">
                      <span className="text-[11px] font-semibold text-ice">{item.category}</span>
                      <span className="text-[15px] font-bold text-ink sm:text-base">{item.q}</span>
                    </span>
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                        isOpen ? "rotate-45 bg-ice text-white" : "bg-[var(--surface-2)] text-ink-muted"
                      }`}
                      aria-hidden
                    >
                      <Plus className="size-4" />
                    </span>
                  </button>
                </h3>
                {isOpen ? (
                  <div className="fade-in pb-5 pe-10">
                    <p className="max-w-[65ch] text-[15px] leading-8 text-ink-muted">{item.a}</p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
