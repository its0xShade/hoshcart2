"use client";

import { Gift, Users } from "lucide-react";

import { CopyButton } from "@/components/ui/CopyButton";
import { faDigits, formatDateTime, formatToman } from "@/lib/format";
import type { Referral } from "@/lib/types";

export function ReferralCard({ referral }: { referral: Referral }) {
  return (
    <div className="space-y-4">
      <div className="glass-strong rim relative overflow-hidden rounded-[28px] p-6">
        <div
          className="pointer-events-none absolute -end-12 -top-16 size-48 rounded-full opacity-60 blur-3xl"
          style={{ background: "var(--orb-2)" }}
          aria-hidden
        />
        <div className="relative">
          <h2 className="text-[length:var(--text-title)] font-extrabold text-ink">لینک دعوت اختصاصی شما</h2>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-8 text-ink-muted">
            دوستانتان را دعوت کنید. با اولین خرید هر دوست، مبلغ پاداش به کیف پول شما اضافه می‌شود.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <div className="ltr-isolate flex h-12 flex-1 items-center overflow-hidden rounded-full bg-[var(--surface-2)] px-4 font-mono text-sm text-ink">
              <span className="truncate">{referral.link}</span>
            </div>
            <CopyButton value={referral.link} label="کپی لینک" className="h-12 px-5" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
            <span>کد دعوت:</span>
            <span className="ltr-isolate rounded-full bg-[var(--surface-2)] px-3 py-1 font-mono font-semibold text-ink">
              {referral.code}
            </span>
            <CopyButton value={referral.code} label="کپی کد" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="surface rounded-[24px] p-5">
          <span className="grid size-10 place-items-center rounded-[13px] bg-ice/10 text-ice">
            <Users className="size-[18px]" aria-hidden />
          </span>
          <p className="mt-4 text-xs text-ink-faint">تعداد دعوت‌شدگان</p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink">{faDigits(referral.invited_count)}</p>
        </div>
        <div className="surface rounded-[24px] p-5">
          <span className="grid size-10 place-items-center rounded-[13px] bg-mint/12 text-mint">
            <Gift className="size-[18px]" aria-hidden />
          </span>
          <p className="mt-4 text-xs text-ink-faint">مجموع پاداش</p>
          <p className="tabular mt-1 text-2xl font-extrabold text-ink">
            {formatToman(referral.total_reward_irr)}{" "}
            <span className="text-xs font-medium text-ink-muted">تومان</span>
          </p>
        </div>
      </div>

      <div className="surface rounded-[28px] p-5 sm:p-6">
        <h2 className="text-base font-bold text-ink">پاداش‌های اخیر</h2>
        {referral.rewards.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            هنوز پاداشی ثبت نشده است. لینک دعوت را برای دوستانتان بفرستید.
          </p>
        ) : (
          <ul className="mt-3 space-y-1">
            {referral.rewards.map((reward) => (
              <li key={reward.id} className="flex items-center justify-between rounded-[14px] px-2 py-3.5 text-sm">
                <span className="text-ink-muted">{formatDateTime(reward.created_at)}</span>
                <span className="tabular font-bold text-mint">+{formatToman(reward.amount_irr)} تومان</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
