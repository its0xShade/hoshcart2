"use client";

import { KeyRound, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { CopyButton } from "@/components/ui/CopyButton";
import { api, ApiError } from "@/lib/api";
import { faDigits } from "@/lib/format";
import type { Otp } from "@/lib/types";

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function OtpVault({ orderId }: { orderId: string }) {
  const [otp, setOtp] = useState<Otp | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchOtp = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.otp(orderId);
      setOtp(data);
      setRemaining(data.seconds_remaining);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "دریافت کد ورود ناموفق بود");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!otp) return;
    timerRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          void fetchOtp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [otp, fetchOtp]);

  const period = otp?.source === "email" ? 60 : 30;
  const progress = Math.max(0, Math.min(1, remaining / period));
  const offset = CIRCUMFERENCE * (1 - progress);
  const spaced = otp ? faDigits(otp.code.replace(/(\d{3})(?=\d)/, "$1 ")) : "";

  return (
    <div className="glass-strong relative overflow-hidden rounded-[24px] p-5 sm:p-6">
      <div className="pointer-events-none absolute -top-24 -left-16 size-56 rounded-full bg-ice/15 blur-3xl" aria-hidden />
      <div className="relative">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <KeyRound className="size-4 text-ice" aria-hidden />
            کد ورود یک‌بارمصرف
          </h2>
          {otp ? (
            <span className="text-[11px] text-ink-faint">
              {otp.source === "email" ? "استخراج از ایمیل" : "کد TOTP"}
            </span>
          ) : null}
        </div>

        {otp ? (
          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <p className="tabular font-mono text-[40px] font-semibold leading-none tracking-[0.16em] text-ink sm:text-[46px]">
                {spaced}
              </p>
              <p className="mt-3 text-[11px] text-ink-muted">تا تازه‌سازی خودکار: {faDigits(remaining)} ثانیه</p>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="relative grid size-16 place-items-center">
                <svg className="absolute inset-0 -rotate-90" viewBox="0 0 64 64" aria-hidden>
                  <circle cx="32" cy="32" r={RADIUS} fill="none" stroke="var(--line-strong)" strokeWidth="3.5" />
                  <circle
                    cx="32"
                    cy="32"
                    r={RADIUS}
                    fill="none"
                    stroke="#7DD3FC"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={offset}
                    style={{ transition: "stroke-dashoffset 0.9s linear" }}
                  />
                </svg>
                <span className="tabular text-sm font-semibold text-ice">{faDigits(remaining)}</span>
              </div>
              <CopyButton value={otp.code} label="کپی کد" />
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <p className="text-[13px] leading-7 text-ink-muted">
              کد ۶ رقمی ورود را همین حالا دریافت کنید. کد به‌صورت خودکار هر ۳۰ ثانیه تازه می‌شود.
            </p>
            <button
              type="button"
              onClick={fetchOtp}
              disabled={loading}
              className="mt-4 inline-flex h-11 cursor-pointer items-center gap-2 rounded-[14px] bg-gradient-to-b from-ice to-ice-strong px-5 text-sm font-medium text-on-ice shadow-[0_10px_30px_-12px_rgba(56,189,248,0.8)] transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
              دریافت کد ورود
            </button>
          </div>
        )}

        {error ? (
          <p className="mt-4 rounded-xl border border-rose/25 bg-rose/10 px-3.5 py-2.5 text-[13px] text-rose" role="alert">
            {error}
          </p>
        ) : null}

        {otp ? (
          <button
            type="button"
            onClick={fetchOtp}
            disabled={loading}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-ink-muted transition-colors hover:text-ink disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            تازه‌سازی دستی کد
          </button>
        ) : null}
      </div>
    </div>
  );
}
