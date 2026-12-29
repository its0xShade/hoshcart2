"use client";

import { useEffect, useState } from "react";

import { faDigits } from "@/lib/format";

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function OtpDemo() {
  const [code, setCode] = useState("482910");
  const [remaining, setRemaining] = useState(30);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setCode(randomCode());
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const progress = Math.max(0, Math.min(1, remaining / 30));
  const offset = CIRCUMFERENCE * (1 - progress);
  const spaced = faDigits(code.replace(/(\d{3})(?=\d)/, "$1 "));

  return (
    <div className="glass-strong rim relative overflow-hidden rounded-[28px] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink-muted">
          <span className="size-2 rounded-full bg-mint shadow-[0_0_0_4px_color-mix(in_srgb,var(--green)_18%,transparent)]" aria-hidden />
          نمایش زنده کد ورود
        </span>
        <span className="text-[11px] font-medium text-ink-faint">TOTP · ۳۰ ثانیه</span>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <p
          dir="ltr"
          className="ltr-isolate tabular font-sans text-[38px] font-bold leading-none tracking-[0.12em] text-ink sm:text-[46px]"
          aria-live="off"
        >
          {spaced}
        </p>
        <div className="relative grid size-16 shrink-0 place-items-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 64 64" aria-hidden>
            <circle cx="32" cy="32" r={RADIUS} fill="none" stroke="var(--separator-strong)" strokeWidth="3.5" />
            <circle
              cx="32"
              cy="32"
              r={RADIUS}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 0.9s linear" }}
            />
          </svg>
          <span className="tabular text-base font-bold text-ice">{faDigits(remaining)}</span>
        </div>
      </div>

      <p className="mt-4 text-[13px] leading-7 text-ink-muted">
        کد به‌صورت خودکار تازه می‌شود؛ لازم نیست منتظر پشتیبانی بمانی.
      </p>
    </div>
  );
}
