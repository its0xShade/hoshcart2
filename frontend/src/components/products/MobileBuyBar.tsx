"use client";

import { ArrowDown } from "lucide-react";
import { useEffect, useState } from "react";

import { formatToman } from "@/lib/format";

export function MobileBuyBar({ priceIrr, label = "انتخاب پلن" }: { priceIrr: number; label?: string }) {
  const [buyBoxVisible, setBuyBoxVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById("buy-box");
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setBuyBoxVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  if (buyBoxVisible) return null;

  return (
    <div className="glass-strong fixed inset-x-3 bottom-3 z-[280] mx-auto flex max-w-md items-center justify-between gap-3 rounded-full p-2 ps-5 lg:hidden">
      <div>
        <p className="text-[11px] text-ink-faint">شروع از</p>
        <p className="tabular text-[15px] font-extrabold text-ink">
          {formatToman(priceIrr)} <span className="text-xs font-medium text-ink-muted">تومان</span>
        </p>
      </div>
      <a
        href="#buy-box"
        className="press inline-flex h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--accent)_75%,transparent)]"
      >
        {label}
        <ArrowDown className="size-4" aria-hidden />
      </a>
    </div>
  );
}
