"use client";

import { Check, Copy, Eye, EyeOff, RefreshCw, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { faDigits } from "@/lib/format";

const PERIOD = 30;
const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function codeForSlice(slice: number): string {
  let x = (slice * 2654435761) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 1274126177) >>> 0;
  return String(100000 + (x % 900000));
}

function useOtp() {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const slice = Math.floor(now / 1000 / PERIOD);
  const remaining = PERIOD - (Math.floor(now / 1000) % PERIOD);
  const code = useMemo(() => codeForSlice(slice), [slice]);
  return { code, remaining };
}

function CopyIconButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard may be unavailable in previews */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [value]);
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "کپی شد" : label}
      className="grid size-8 cursor-pointer place-items-center rounded-lg border border-line bg-surface-soft text-ink-muted transition-all duration-200 hover:border-ice/40 hover:text-ink active:scale-95"
    >
      {copied ? <Check className="size-3.5 text-mint" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    </button>
  );
}

export function VaultDemo() {
  const { code, remaining } = useOtp();
  const [revealed, setRevealed] = useState(false);
  const progress = remaining / PERIOD;
  const offset = CIRCUMFERENCE * (1 - progress);

  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      <div className="absolute -inset-8 -z-10 rounded-[40px] bg-[radial-gradient(60%_60%_at_60%_30%,rgba(56,189,248,0.22),transparent_70%)] blur-2xl" />

      <div className="glass absolute -top-5 left-6 hidden h-24 w-[78%] -rotate-3 rounded-[22px] sm:block" aria-hidden />

      <div className="glass-strong relative rounded-[26px] p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl border border-line bg-[#10A37F]/15 text-sm font-bold text-mint">
              G
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">ChatGPT Plus</p>
              <p className="text-[11px] text-ink-faint">پلن یک‌ماهه · سفارش #HC-۲۴۸۱</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/25 bg-mint/10 px-2.5 py-1 text-[11px] font-medium text-mint">
            <span className="size-1.5 rounded-full bg-mint" aria-hidden />
            تحویل‌شده
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-[10px] text-ink-faint">ایمیل اکانت</p>
              <p className="ltr-isolate truncate font-mono text-[13px] text-ink">sara.m@hooshcard.demo</p>
            </div>
            <CopyIconButton value="sara.m@hooshcard.demo" label="کپی ایمیل" />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-[10px] text-ink-faint">رمز عبور</p>
              <p className="ltr-isolate font-mono text-[13px] tracking-wider text-ink">
                {revealed ? "Hc!9xQ2mT7" : "••••••••••"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRevealed((v) => !v)}
                aria-label={revealed ? "پنهان کردن رمز" : "نمایش رمز"}
                className="grid size-8 cursor-pointer place-items-center rounded-lg border border-line bg-surface-soft text-ink-muted transition-all duration-200 hover:border-ice/40 hover:text-ink active:scale-95"
              >
                {revealed ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
              </button>
              <CopyIconButton value="Hc!9xQ2mT7" label="کپی رمز" />
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-ice/20 bg-[linear-gradient(180deg,rgba(56,189,248,0.12),rgba(56,189,248,0.03))] p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] text-ice/80">کد ورود یک‌بارمصرف (2FA)</p>
              <p className="tabular mt-1 font-mono text-[34px] font-semibold leading-none tracking-[0.18em] text-ink">
                {faDigits(code.replace(/(\d{3})(?=\d)/, "$1 "))}
              </p>
            </div>
            <div className="relative grid size-14 place-items-center">
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48" aria-hidden>
                <circle cx="24" cy="24" r={RADIUS} fill="none" stroke="var(--line-strong)" strokeWidth="3" />
                <circle
                  cx="24"
                  cy="24"
                  r={RADIUS}
                  fill="none"
                  stroke="#7DD3FC"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={offset}
                  style={{ transition: "stroke-dashoffset 0.9s linear" }}
                />
              </svg>
              <span className="tabular text-sm font-semibold text-ice">{faDigits(remaining)}</span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="size-3" aria-hidden />
              کد هر ۳۰ ثانیه خودکار تازه می‌شود
            </span>
            <span className="inline-flex items-center gap-1.5 text-mint">
              <ShieldCheck className="size-3.5" aria-hidden />
              گارانتی ۳۰ روزه
            </span>
          </div>
        </div>
      </div>

      <div className="glass animate-float-y absolute -bottom-7 -left-3 hidden items-center gap-2 rounded-2xl px-3.5 py-2.5 text-[11px] text-ink-muted sm:flex">
        <span className="size-1.5 rounded-full bg-mint" aria-hidden />
        تحویل در کمتر از ۶۰ ثانیه
      </div>
    </div>
  );
}
