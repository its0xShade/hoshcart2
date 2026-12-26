const brands = ["OpenAI", "Anthropic", "Cursor", "Perplexity", "Google Gemini", "GitHub Copilot", "Midjourney", "Notion AI"];

export function BrandMarquee() {
  const row = [...brands, ...brands];
  return (
    <section aria-label="سرویس‌های پشتیبانی‌شده" className="relative border-y border-line bg-surface-soft py-6">
      <div className="mx-auto max-w-6xl px-5">
        <p className="mb-4 text-center text-[11px] tracking-wide text-ink-faint">اکانت سرویس‌هایی که هر روز با آن‌ها کار می‌کنید</p>
        <div className="relative overflow-hidden [mask-image:linear-gradient(to_left,transparent,black_12%,black_88%,transparent)]">
          <div className="animate-marquee flex w-max items-center gap-10">
            {row.map((brand, index) => (
              <span key={`${brand}-${index}`} className="flex items-center gap-10 whitespace-nowrap text-[15px] font-medium tracking-tight text-ink-muted/70">
                {brand}
                <span className="size-1 rounded-full bg-ink-faint/50" aria-hidden />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
