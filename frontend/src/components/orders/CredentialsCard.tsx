"use client";

import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { CopyButton } from "@/components/ui/CopyButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { daysLeft, faDigits, formatDate } from "@/lib/format";
import type { Credentials } from "@/lib/types";

export function CredentialsCard({ credentials }: { credentials: Credentials }) {
  const [revealed, setRevealed] = useState(false);
  const left = daysLeft(credentials.warranty_until);

  return (
    <div className="glass-strong rim rounded-[28px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">اطلاعات اکانت</h2>
        <StatusPill tone="mint" dot>
          <ShieldCheck className="size-3.5" aria-hidden />
          گارانتی فعال، {faDigits(left)} روز مانده
        </StatusPill>
      </div>

      <div className="mt-5 space-y-2.5">
        <div className="flex items-center justify-between gap-3 rounded-[18px] bg-[var(--surface-2)] px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs text-ink-faint">ایمیل</p>
            <p className="ltr-isolate truncate text-left font-mono text-[15px] text-ink">{credentials.email}</p>
          </div>
          <CopyButton value={credentials.email} label="کپی" />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[18px] bg-[var(--surface-2)] px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs text-ink-faint">رمز عبور</p>
            <p className="ltr-isolate truncate text-left font-mono text-[15px] text-ink">
              {revealed ? credentials.password : "••••••••••••"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? "پنهان کردن رمز" : "نمایش رمز"}
              className="press grid size-11 place-items-center rounded-full bg-[var(--surface-2)] text-ink-muted transition-colors hover:text-ink"
            >
              {revealed ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
            <CopyButton value={credentials.password} label="کپی" />
          </div>
        </div>
      </div>

      {credentials.notes ? (
        <p className="mt-3 rounded-[18px] bg-[var(--surface-2)] px-4 py-3 text-sm leading-7 text-ink-muted">
          {credentials.notes}
        </p>
      ) : null}

      <p className="mt-4 text-xs leading-6 text-ink-faint">
        پایان گارانتی: {formatDate(credentials.warranty_until)}. این اطلاعات را در اختیار دیگران قرار ندهید.
      </p>
    </div>
  );
}
