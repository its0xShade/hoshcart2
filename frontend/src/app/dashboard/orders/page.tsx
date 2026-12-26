import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, PackageOpen } from "lucide-react";

import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { formatDateTime, formatToman, statusLabel, statusTone } from "@/lib/format";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "سفارش‌های من" };
export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const token = await getToken();
  const orders = (await serverFetch<Order[]>("/orders", { token })) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">سفارش‌های من</h1>
        <p className="mt-2 text-sm text-ink-muted">همه سفارش‌ها، وضعیت پرداخت و دسترسی به اکانت‌ها.</p>
      </div>

      {orders.length === 0 ? (
        <div className="glass rounded-[24px] p-10 text-center">
          <PackageOpen className="mx-auto size-8 text-ink-faint" aria-hidden />
          <p className="mt-4 text-sm text-ink-muted">هنوز سفارشی ندارید.</p>
          <Link href="/products" className="mt-4 inline-block cursor-pointer text-sm text-ice hover:underline">
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="glass glass-hover flex cursor-pointer flex-col gap-3 rounded-[22px] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h2 className="truncate text-[15px] font-semibold text-ink">{order.product_name}</h2>
                  <StatusPill tone={statusTone(order.status)}>{statusLabel(order.status)}</StatusPill>
                </div>
                <p className="mt-1.5 text-[12px] text-ink-muted">
                  {order.plan_name} · {formatDateTime(order.created_at)} · سفارش <span className="ltr-isolate font-mono">{order.id.slice(0, 8)}</span>
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="tabular text-sm font-semibold text-ink">{formatToman(order.amount_irr)} تومان</span>
                <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-ink-muted">
                  <ArrowLeft className="size-4" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
