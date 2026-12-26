import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, PackageOpen } from "lucide-react";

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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">سفارش‌های من</h1>
        <p className="mt-2 text-sm text-ink-muted">همه سفارش‌ها، وضعیت پرداخت و دسترسی به اکانت‌ها.</p>
      </div>

      {orders.length === 0 ? (
        <div className="surface rounded-[28px] p-10 text-center">
          <PackageOpen className="mx-auto size-8 text-ink-faint" aria-hidden />
          <p className="mt-4 text-sm text-ink-muted">هنوز سفارشی ندارید.</p>
          <Link href="/products" className="mt-2 inline-flex h-11 items-center text-sm font-semibold text-ice">
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="surface glass-hover flex flex-col gap-3 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="truncate text-base font-bold text-ink">{order.product_name}</h2>
                  <StatusPill tone={statusTone(order.status)}>{statusLabel(order.status)}</StatusPill>
                </div>
                <p className="mt-1.5 text-[13px] text-ink-muted">
                  {order.plan_name}، {formatDateTime(order.created_at)}، سفارش{" "}
                  <span className="ltr-isolate font-mono">{order.id.slice(0, 8)}</span>
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="tabular text-sm font-bold text-ink">{formatToman(order.amount_irr)} تومان</span>
                <ChevronLeft className="size-4 shrink-0 text-ink-faint" aria-hidden />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
