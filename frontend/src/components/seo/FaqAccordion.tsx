import { Plus } from "lucide-react";

import type { Faq } from "@/lib/types";

export function FaqAccordion({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="glass overflow-hidden rounded-[28px] px-5 sm:px-7">
      {faqs.map((faq, index) => (
        <details
          key={faq.question}
          className={`group ${index > 0 ? "border-t border-[var(--separator)]" : ""}`}
          open={index === 0}
        >
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-4 text-[15px] font-bold text-ink [&::-webkit-details-marker]:hidden">
            {faq.question}
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-ink-muted transition-all duration-300 group-open:rotate-45 group-open:bg-ice group-open:text-white">
              <Plus className="size-4" aria-hidden />
            </span>
          </summary>
          <p className="pb-5 pe-10 text-[15px] leading-8 text-ink-muted">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}
