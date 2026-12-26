import { Plus } from "lucide-react";

import { faDigits } from "@/lib/format";
import type { Faq } from "@/lib/types";

export function FaqAccordion({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="space-y-3">
      {faqs.map((faq, index) => (
        <details key={faq.question} className="glass group rounded-[20px] px-5 py-4" open={index === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-medium text-ink [&::-webkit-details-marker]:hidden">
            <span className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ice/10 text-[10px] font-semibold text-ice">
                {faDigits(index + 1)}
              </span>
              {faq.question}
            </span>
            <Plus className="size-4 shrink-0 text-ink-faint transition-transform duration-200 group-open:rotate-45" aria-hidden />
          </summary>
          <p className="mt-3 ps-7 text-[13px] leading-8 text-ink-muted">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}
