"use client";

import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { CopyButton } from "@/components/ui/CopyButton";
import { formatDate, daysLeft, faDigits } from "@/lib/format";
import type { Credentials } from "@/lib/types";

export function CredentialsCard({ credentials }: { credentials: Credentials }) {
  const [revealed, setRevealed] = useState(false);
  const left = daysLeft(credentials.warranty_until);

  return (
    <div className="glass-strong rounded-[24px] p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">اطلاعات اکانت</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/25 bg-mint/10 px-2.5 py-1 text-[11px] text-mint">
          <ShieldCheck className="size-3.5" aria-hidden />
          گارانتی فعال · {faDigits(left)} روز مانده
        </span>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[11px] text-ink-faint">ایمیل</p>
            <p className="ltr-isolate truncate font-mono text-sm text-ink">{credentials.email}</p>
          </div>
          <CopyButton value={credentials.email} label="کپی" />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[11px] text-ink-faint">رمز عبور</p>
            <p className="ltr-isolate truncate font-mono text-sm tracking-wider text-ink">
              {revealed ? credentials.password : "••••••••••••"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? "پنهان کردن رمز" : "نمایش رمز"}
              className="grid size-9 cursor-pointer place-items-center rounded-xl border border-line bg-surface-soft text-ink-muted transition-all hover:border-ice/40 hover:text-ink active:scale-95"
            >
              {revealed ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
            <CopyButton value={credentials.password} label="کپی" />
          </div>
        </div>
      </div>

      {credentials.notes ? (
        <p className="mt-4 rounded-2xl border border-line bg-surface-soft px-4 py-3 text-[12px] leading-6 text-ink-muted">
          {credentials.notes}
        </p>
      ) : null}

      <p className="mt-4 text-[11px] text-ink-faint">
        پایان گارانتی: {formatDate(credentials.warranty_until)} · این اطلاعات را در اختیار دیگران قرار ندهید.
      </p>
    </div>
  );
}
