"use client";

import { Gift, Users } from "lucide-react";

import { CopyButton } from "@/components/ui/CopyButton";
import { faDigits, formatDateTime, formatToman } from "@/lib/format";
import type { Referral } from "@/lib/types";

export function ReferralCard({ referral }: { referral: Referral }) {
  return (
    <div className="space-y-4">
      <div className="glass-strong relative overflow-hidden rounded-[24px] p-6">
        <div className="pointer-events-none absolute -top-24 -left-16 size-56 rounded-full bg-ice/15 blur-3xl" aria-hidden />
        <div className="relative">
          <span className="grid size-10 place-items-center rounded-2xl border border-line bg-surface-soft text-ice">
            <Gift className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-ink">لینک دعوت اختصاصی شما</h2>
          <p className="mt-2 text-[13px] leading-7 text-ink-muted">
            دوستانتان را دعوت کنید. با اولین خرید هر دوست، مبلغ پاداش به کیف پول شما اضافه می‌شود.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <div className="ltr-isolate flex h-12 flex-1 items-center overflow-hidden rounded-[14px] border border-line bg-surface-soft px-4 font-mono text-[13px] text-ink">
              <span className="truncate">{referral.link}</span>
            </div>
            <CopyButton value={referral.link} label="کپی لینک" className="h-12 px-4" />
          </div>

          <div className="mt-4 flex items-center gap-2 text-[12px] text-ink-muted">
            <span>کد دعوت:</span>
            <span className="ltr-isolate rounded-lg border border-line bg-surface-soft px-2.5 py-1 font-mono text-ink">{referral.code}</span>
            <CopyButton value={referral.code} label="کپی کد" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="glass rounded-[22px] p-5">
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-ice">
            <Users className="size-4" aria-hidden />
          </span>
          <p className="mt-4 text-[11px] text-ink-faint">تعداد دعوت‌شدگان</p>
          <p className="tabular mt-1 text-2xl font-bold text-ink">{faDigits(referral.invited_count)}</p>
        </div>
        <div className="glass rounded-[22px] p-5">
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-mint">
            <Gift className="size-4" aria-hidden />
          </span>
          <p className="mt-4 text-[11px] text-ink-faint">مجموع پاداش</p>
          <p className="tabular mt-1 text-2xl font-bold text-ink">
            {formatToman(referral.total_reward_irr)} <span className="text-xs font-normal text-ink-muted">تومان</span>
          </p>
        </div>
      </div>

      <div className="glass rounded-[24px] p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink">پاداش‌های اخیر</h2>
        {referral.rewards.length === 0 ? (
          <p className="mt-4 text-[13px] text-ink-muted">هنوز پاداشی ثبت نشده است. لینک دعوت را برای دوستانتان بفرستید.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {referral.rewards.map((reward) => (
              <li key={reward.id} className="flex items-center justify-between py-3.5 text-[13px]">
                <span className="text-ink-muted">{formatDateTime(reward.created_at)}</span>
                <span className="tabular font-semibold text-mint">+{formatToman(reward.amount_irr)} تومان</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
