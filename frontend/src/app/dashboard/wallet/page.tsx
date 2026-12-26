import type { Metadata } from "next";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";

import { TopupForm } from "@/components/wallet/TopupForm";
import { serverFetch } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { formatDateTime, formatToman } from "@/lib/format";
import type { Wallet as WalletType } from "@/lib/types";

export const metadata: Metadata = { title: "کیف پول" };
export const dynamic = "force-dynamic";

const kindLabels: Record<string, string> = {
  topup: "شارژ کیف پول",
  purchase: "خرید",
  referral: "پاداش دعوت",
  refund: "بازگشت وجه",
  admin: "تعدیل ادمین",
};

export default async function WalletPage() {
  const token = await getToken();
  const wallet = (await serverFetch<WalletType>("/wallet", { token })) ?? { balance: 0, transactions: [] };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">کیف پول</h1>
        <p className="mt-2 text-sm text-ink-muted">موجودی را شارژ کنید و خریدها را سریع‌تر نهایی کنید.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="glass-strong relative overflow-hidden rounded-[24px] p-6">
          <div className="pointer-events-none absolute -top-20 -left-16 size-52 rounded-full bg-ice/15 blur-3xl" aria-hidden />
          <div className="relative">
            <span className="grid size-10 place-items-center rounded-2xl border border-line bg-surface-soft text-ice">
              <Wallet className="size-5" aria-hidden />
            </span>
            <p className="mt-5 text-[12px] text-ink-faint">موجودی فعلی</p>
            <p className="tabular mt-1 text-4xl font-bold text-ink">
              {formatToman(wallet.balance)} <span className="text-sm font-normal text-ink-muted">تومان</span>
            </p>
            <p className="mt-3 text-[11px] leading-6 text-ink-faint">
              موجودی کیف پول قابل استفاده برای خرید و تمدید آنی است و قابل برداشت نقدی نیست.
            </p>
          </div>
        </div>
        <TopupForm />
      </div>

      <div className="glass rounded-[24px] p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink">تراکنش‌ها</h2>
        {wallet.transactions.length === 0 ? (
          <p className="mt-5 text-[13px] text-ink-muted">هنوز تراکنشی ثبت نشده است.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {wallet.transactions.map((tx) => {
              const positive = tx.amount > 0;
              return (
                <li key={tx.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid size-9 place-items-center rounded-xl border ${
                        positive ? "border-mint/25 bg-mint/10 text-mint" : "border-rose/25 bg-rose/10 text-rose"
                      }`}
                    >
                      {positive ? <ArrowDownLeft className="size-4" aria-hidden /> : <ArrowUpRight className="size-4" aria-hidden />}
                    </span>
                    <div>
                      <p className="text-[13px] font-medium text-ink">{kindLabels[tx.kind] ?? tx.kind}</p>
                      <p className="mt-0.5 text-[11px] text-ink-faint">{formatDateTime(tx.created_at)}</p>
                    </div>
                  </div>
                  <span className={`tabular text-[13px] font-semibold ${positive ? "text-mint" : "text-rose"}`}>
                    {positive ? "+" : "−"}
                    {formatToman(Math.abs(tx.amount))} تومان
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
