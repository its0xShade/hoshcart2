"use client";

import { Check, Copy, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export type PromptItem = {
  id: string;
  title: string;
  tool: "ChatGPT" | "Claude" | "Cursor" | "Perplexity";
  brand: string;
  accent: string;
  slug: string;
  category: string;
  prompt: string;
};

export function PromptsLibrary({ items }: { items: PromptItem[] }) {
  const { toast } = useToast();
  const [tool, setTool] = useState("همه");
  const [category, setCategory] = useState("همه");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const tools = useMemo(() => ["همه", ...Array.from(new Set(items.map((i) => i.tool)))], [items]);
  const categories = useMemo(() => ["همه", ...Array.from(new Set(items.map((i) => i.category)))], [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const okTool = tool === "همه" || item.tool === tool;
      const okCat = category === "همه" || item.category === category;
      const okQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return okTool && okCat && okQ;
    });
  }, [items, tool, category, query]);

  async function copyPrompt(item: PromptItem) {
    try {
      await navigator.clipboard.writeText(item.prompt);
      setCopiedId(item.id);
      toast("پرامپت کپی شد!", "success");
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      toast("کپی انجام نشد", "error");
    }
  }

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
            placeholder="جستجو در پرامپت‌ها (مثلاً ریفکتور، سئو، ایمیل)…"
            aria-label="جستجو در پرامپت‌ها"
            className="field"
            style={{ paddingInlineStart: 44 }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {tools.map((item) => {
          const active = tool === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setTool(item)}
              aria-pressed={active}
              className={`press inline-flex h-10 items-center rounded-full px-4 text-sm font-medium transition-all ${
                active
                  ? "bg-[var(--accent)] text-white shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                  : "glass text-ink-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          );
        })}
        <span className="mx-1 hidden h-5 w-px bg-[var(--separator-strong)] sm:inline-block" aria-hidden />
        {categories.map((item) => {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={active}
              className={`press inline-flex h-10 items-center rounded-full px-3.5 text-xs font-semibold transition-all ${
                active ? "bg-ice/14 text-ice" : "bg-[var(--surface-2)] text-ink-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="surface mt-6 rounded-[28px] p-10 text-center text-[15px] text-ink-muted">
          پرامپتی با این فیلتر پیدا نشد.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const copied = copiedId === item.id;
            return (
              <article key={item.id} className="surface glass-hover flex h-full flex-col rounded-[28px] p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-[13px]"
                      style={{ background: `color-mix(in srgb, ${item.accent} 16%, transparent)` }}
                    >
                      <BrandMark brand={item.brand} accent={item.accent} className="size-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-ink">{item.title}</h2>
                      <p className="mt-0.5 text-xs text-ink-faint">
                        {item.tool} · {item.category}
                      </p>
                    </div>
                  </div>
                </div>

                <pre className="mt-4 flex-1 whitespace-pre-wrap rounded-[18px] bg-[var(--surface-2)] p-4 font-sans text-[14px] leading-7 text-ink-muted">
                  {item.prompt}
                </pre>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <Button onClick={() => copyPrompt(item)} size="sm" variant={copied ? "secondary" : "primary"}>
                    {copied ? <Check className="size-4 text-mint" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    {copied ? "کپی شد!" : "کپی پرامپت"}
                  </Button>
                  <Button href={`/products/${item.slug}`} size="sm" variant="ghost">
                    <Sparkles className="size-3.5 text-ice" aria-hidden />
                    خرید {item.tool}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
