import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Gift, Package, Plus, Wallet } from "lucide-react";

import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { getCurrentUser, getToken } from "@/lib/auth";
import { faDigits, formatDateTime, formatToman, statusLabel, statusTone } from "@/lib/format";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "داشبورد" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [user, token] = await Promise.all([getCurrentUser(), getToken()]);
  const orders = (await serverFetch<Order[]>("/orders", { token })) ?? [];
  if (!user) return null;

  const active = orders.filter((o) => o.status === "delivered" && o.expires_at && new Date(o.expires_at) > new Date());
  const recent = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">سلام{user.first_name ? `، ${user.first_name}` : ""}</h1>
        <p className="mt-2 text-sm text-ink-muted">خلاصه‌ای از حساب، سفارش‌ها و کیف پول شما.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="glass rounded-[22px] p-5">
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-ice">
            <Package className="size-4" aria-hidden />
          </span>
          <p className="mt-4 text-[11px] text-ink-faint">اشتراک‌های فعال</p>
          <p className="tabular mt-1 text-2xl font-bold text-ink">{faDigits(active.length)}</p>
        </div>
        <div className="glass rounded-[22px] p-5">
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-mint">
            <Wallet className="size-4" aria-hidden />
          </span>
          <p className="mt-4 text-[11px] text-ink-faint">موجودی کیف پول</p>
          <p className="tabular mt-1 text-2xl font-bold text-ink">
            {formatToman(user.wallet_balance)} <span className="text-xs font-normal text-ink-muted">تومان</span>
          </p>
        </div>
        <div className="glass rounded-[22px] p-5">
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-ice">
            <Gift className="size-4" aria-hidden />
          </span>
          <p className="mt-4 text-[11px] text-ink-faint">کد دعوت شما</p>
          <p className="ltr-isolate mt-1 font-mono text-xl font-bold tracking-wider text-ink">{user.referral_code}</p>
        </div>
      </div>

      <div className="glass rounded-[24px] p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">سفارش‌های اخیر</h2>
          <Link href="/dashboard/orders" className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-ink-muted transition-colors hover:text-ink">
            همه سفارش‌ها
            <ArrowLeft className="size-3.5" aria-hidden />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
            <p className="text-sm text-ink-muted">هنوز سفارشی ثبت نکرده‌اید.</p>
            <Link
              href="/products"
              className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-b from-ice to-ice-strong px-4 text-[13px] font-medium text-on-ice"
            >
              <Plus className="size-4" aria-hidden />
              خرید اولین اکانت
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recent.map((order) => (
              <li key={order.id}>
                <Link href={`/orders/${order.id}`} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-3.5 transition-colors hover:bg-surface-soft">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {order.product_name} <span className="font-normal text-ink-muted">— {order.plan_name}</span>
                    </p>
                    <p className="mt-1 text-[11px] text-ink-faint">{formatDateTime(order.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular hidden text-[13px] text-ink-muted sm:block">{formatToman(order.amount_irr)} تومان</span>
                    <StatusPill tone={statusTone(order.status)}>{statusLabel(order.status)}</StatusPill>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
