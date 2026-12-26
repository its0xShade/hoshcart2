import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft, Clock, CreditCard, Headset, ReceiptText, ShieldCheck } from "lucide-react";

import { CredentialsCard } from "@/components/orders/CredentialsCard";
import { OrderActions } from "@/components/orders/OrderActions";
import { OtpVault } from "@/components/orders/OtpVault";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { getCurrentUser, getToken } from "@/lib/auth";
import { faDigits, formatDateTime, formatToman, statusLabel, statusTone } from "@/lib/format";
import type { Credentials, Order } from "@/lib/types";

export const metadata: Metadata = { title: "جزئیات سفارش" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string; failed?: string }> };

const methodLabels: Record<string, string> = {
  rial: "درگاه ریالی",
  crypto: "پرداخت کریپتو",
  wallet: "کیف پول",
};

export default async function OrderPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const [user, token] = await Promise.all([getCurrentUser(), getToken()]);
  if (!user || !token) redirect(`/login?next=/orders/${id}`);
  const order = await serverFetch<Order>(`/orders/${id}`, { token });
  if (!order) notFound();

  const credentials =
    order.status === "delivered" ? await serverFetch<Credentials>(`/orders/${id}/credentials`, { token }) : null;

  return (
    <div className="mx-auto max-w-5xl px-5 pt-28 pb-10 sm:pt-36">
      <nav className="flex items-center gap-1.5 text-[12px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/dashboard" className="cursor-pointer transition-colors hover:text-ink">
          داشبورد
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">سفارش {order.id.slice(0, 8)}</span>
      </nav>

      {query.paid ? (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-mint/25 bg-mint/10 px-4 py-3 text-[13px] text-mint">
          <ShieldCheck className="size-4" aria-hidden />
          پرداخت شما با موفقیت تأیید شد.
        </div>
      ) : null}
      {query.failed ? (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-rose/25 bg-rose/10 px-4 py-3 text-[13px] text-rose">
          پرداخت ناموفق بود یا لغو شد. می‌توانید دوباره تلاش کنید.
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{order.product_name}</h1>
            <StatusPill tone={statusTone(order.status)} pulse={order.status === "pending_payment"}>
              {statusLabel(order.status)}
            </StatusPill>
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            {order.plan_name} · {faDigits(order.duration_days)} روز گارانتی · سفارش <span className="ltr-isolate font-mono text-xs">{order.id.slice(0, 8)}</span>
          </p>
        </div>
        <Link
          href="/dashboard/support"
          className="glass inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] text-ink-muted transition-colors hover:border-ice/40 hover:text-ink"
        >
          <Headset className="size-4 text-ice" aria-hidden />
          پشتیبانی
        </Link>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          {order.status === "delivered" && credentials ? (
            <>
              <CredentialsCard credentials={credentials} />
              <OtpVault orderId={order.id} />
            </>
          ) : null}
          <OrderActions order={order} user={user} />
          {order.status === "cancelled" || order.status === "expired" ? (
            <div className="glass rounded-[24px] p-6">
              <p className="text-sm text-ink-muted">این سفارش لغو یا منقضی شده است. می‌توانید دوباره از صفحه محصول خرید کنید.</p>
              {order.product_slug ? (
                <Link href={`/products/${order.product_slug}`} className="mt-3 inline-block cursor-pointer text-sm text-ice hover:underline">
                  بازگشت به محصول
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        <aside className="glass h-fit rounded-[24px] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ReceiptText className="size-4 text-ice" aria-hidden />
            خلاصه سفارش
          </h2>
          <dl className="mt-5 space-y-3.5 text-[13px]">
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">مبلغ</dt>
              <dd className="tabular font-semibold text-ink">{formatToman(order.amount_irr)} تومان</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">روش پرداخت</dt>
              <dd className="text-ink">{methodLabels[order.payment_method] ?? order.payment_method}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">تاریخ ثبت</dt>
              <dd className="text-ink">{formatDateTime(order.created_at)}</dd>
            </div>
            {order.paid_at ? (
              <div className="flex items-center justify-between">
                <dt className="text-ink-muted">تاریخ پرداخت</dt>
                <dd className="text-ink">{formatDateTime(order.paid_at)}</dd>
              </div>
            ) : null}
            {order.expires_at ? (
              <div className="flex items-center justify-between border-t border-line pt-3.5">
                <dt className="flex items-center gap-1.5 text-ink-muted">
                  <Clock className="size-3.5" aria-hidden /> پایان گارانتی
                </dt>
                <dd className="text-ink">{formatDateTime(order.expires_at)}</dd>
              </div>
            ) : null}
          </dl>
          <div className="mt-5 rounded-2xl border border-line bg-surface-soft p-3.5 text-[11px] leading-6 text-ink-faint">
            <CreditCard className="mb-1.5 size-3.5 text-ice" aria-hidden />
            اطلاعات اکانت با AES-256-GCM رمزنگاری شده و فقط برای شما نمایش داده می‌شود.
          </div>
        </aside>
      </div>
    </div>
  );
}
