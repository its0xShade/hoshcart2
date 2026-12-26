import type { Metadata } from "next";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">کیف پول</h1>
        <p className="mt-2 text-sm text-ink-muted">موجودی را شارژ کنید و خریدها را سریع‌تر نهایی کنید.</p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="glass-strong rim relative overflow-hidden rounded-[28px] p-6">
          <div
            className="pointer-events-none absolute -end-12 -top-16 size-48 rounded-full opacity-60 blur-3xl"
            style={{ background: "var(--orb-1)" }}
            aria-hidden
          />
          <div className="relative">
            <p className="text-sm text-ink-muted">موجودی فعلی</p>
            <p className="tabular mt-2 text-4xl font-extrabold text-ink">
              {formatToman(wallet.balance)} <span className="text-sm font-medium text-ink-muted">تومان</span>
            </p>
            <p className="mt-4 text-xs leading-6 text-ink-faint">
              موجودی کیف پول قابل استفاده برای خرید و تمدید آنی است و قابل برداشت نقدی نیست.
            </p>
          </div>
        </div>
        <TopupForm />
      </div>

      <div className="surface rounded-[28px] p-5 sm:p-6">
        <h2 className="text-base font-bold text-ink">تراکنش‌ها</h2>
        {wallet.transactions.length === 0 ? (
          <p className="mt-5 text-sm text-ink-muted">هنوز تراکنشی ثبت نشده است.</p>
        ) : (
          <ul className="mt-3 space-y-1">
            {wallet.transactions.map((tx) => {
              const positive = tx.amount > 0;
              return (
                <li key={tx.id} className="flex items-center justify-between gap-3 rounded-[14px] px-2 py-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-full ${
                        positive ? "bg-mint/12 text-mint" : "bg-rose/12 text-rose"
                      }`}
                    >
                      {positive ? (
                        <ArrowDownLeft className="size-4" aria-hidden />
                      ) : (
                        <ArrowUpRight className="size-4" aria-hidden />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{kindLabels[tx.kind] ?? tx.kind}</p>
                      <p className="mt-0.5 text-xs text-ink-faint">{formatDateTime(tx.created_at)}</p>
                    </div>
                  </div>
                  <span className={`tabular shrink-0 text-sm font-bold ${positive ? "text-mint" : "text-rose"}`}>
                    {positive ? "+" : "-"}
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
