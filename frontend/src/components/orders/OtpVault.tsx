"use client";

import { KeyRound, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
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
  const inFlight = useRef(false);

  const fetchOtp = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setError(null);
    try {
      const data = await api.otp(orderId);
      setOtp(data);
      setRemaining(data.seconds_remaining);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "دریافت کد ورود ناموفق بود");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!otp) return;
    const timer = setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otp]);

  useEffect(() => {
    if (!otp || remaining > 0) return;
    void fetchOtp();
  }, [otp, remaining, fetchOtp]);

  const period = otp?.source === "email" ? 60 : 30;
  const progress = Math.max(0, Math.min(1, remaining / period));
  const offset = CIRCUMFERENCE * (1 - progress);
  const spaced = otp ? otp.code.replace(/(\d{3})(?=\d)/, "$1 ") : "";

  return (
    <div className="surface rounded-[28px] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <span className="grid size-9 place-items-center rounded-[12px] bg-ice/10 text-ice">
            <KeyRound className="size-[18px]" aria-hidden />
          </span>
          کد ورود یک‌بارمصرف
        </h2>
        {otp ? (
          <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs text-ink-muted">
            {otp.source === "email" ? "استخراج از ایمیل" : "کد TOTP"}
          </span>
        ) : null}
      </div>

      {otp ? (
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="rounded-[20px] bg-[var(--surface-2)] px-5 py-4">
            <p
              dir="ltr"
              className="tabular ltr-isolate text-right font-mono text-[38px] font-bold leading-none tracking-[0.14em] text-ink sm:text-[44px]"
            >
              {spaced}
            </p>
            <p className="mt-3 text-xs text-ink-muted">تا تازه‌سازی خودکار: {faDigits(remaining)} ثانیه</p>
          </div>
          <div className="flex items-center gap-3 sm:flex-col sm:gap-2">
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
            <CopyButton value={otp.code} label="کپی کد" />
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <p className="max-w-[52ch] text-[15px] leading-8 text-ink-muted">
            کد شش‌رقمی ورود را همین حالا دریافت کنید. کد به‌صورت خودکار هر ۳۰ ثانیه تازه می‌شود.
          </p>
          <Button onClick={fetchOtp} loading={loading} className="mt-4">
            <RefreshCw className="size-4" aria-hidden />
            دریافت کد ورود
          </Button>
        </div>
      )}

      {error ? (
        <p className="mt-4 rounded-[14px] bg-rose/10 px-4 py-3 text-sm text-rose" role="alert">
          {error}
        </p>
      ) : null}

      {otp ? (
        <button
          type="button"
          onClick={fetchOtp}
          disabled={loading}
          className="mt-4 inline-flex h-11 items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
          تازه‌سازی دستی کد
        </button>
      ) : null}
    </div>
  );
}
