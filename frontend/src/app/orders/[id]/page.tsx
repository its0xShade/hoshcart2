import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft, Clock, CreditCard, Headset, ReceiptText, ShieldCheck } from "lucide-react";

import { CredentialsCard } from "@/components/orders/CredentialsCard";
import { OrderActions } from "@/components/orders/OrderActions";
import { OtpVault } from "@/components/orders/OtpVault";
import { ReservationTimer } from "@/components/orders/ReservationTimer";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { getCurrentUser, getToken } from "@/lib/auth";
import { faDigits, formatDateTime, formatToman, statusLabel, statusTone } from "@/lib/format";
import type { Credentials, Order } from "@/lib/types";

export const metadata: Metadata = { title: "جزئیات سفارش", robots: { index: false, follow: false } };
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
    <div className="mx-auto max-w-[1080px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/dashboard" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          داشبورد
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">سفارش {order.id.slice(0, 8)}</span>
      </nav>

      {query.paid ? (
        <div className="mt-5 flex items-center gap-2 rounded-[16px] bg-mint/10 px-4 py-3 text-sm font-medium text-mint" role="status">
          <ShieldCheck className="size-4 shrink-0" aria-hidden />
          پرداخت شما با موفقیت تأیید شد.
        </div>
      ) : null}
      {query.failed ? (
        <div className="mt-5 flex items-center gap-2 rounded-[16px] bg-rose/10 px-4 py-3 text-sm font-medium text-rose" role="alert">
          پرداخت ناموفق بود یا لغو شد. می‌توانید دوباره تلاش کنید.
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{order.product_name}</h1>
            <StatusPill tone={statusTone(order.status)} dot>
              {statusLabel(order.status)}
            </StatusPill>
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            {order.plan_name}، {faDigits(order.duration_days)} روز گارانتی، سفارش{" "}
            <span className="ltr-isolate font-mono text-xs">{order.id.slice(0, 8)}</span>
          </p>
          {order.status === "pending_payment" ? (
            <div className="mt-3">
              <ReservationTimer createdAt={order.created_at} />
            </div>
          ) : null}
        </div>
        <Link
          href="/dashboard/support"
          className="glass press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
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
            <div className="surface rounded-[28px] p-6">
              <p className="text-sm leading-7 text-ink-muted">
                این سفارش لغو یا منقضی شده است. می‌توانید دوباره از صفحه محصول خرید کنید.
              </p>
              {order.product_slug ? (
                <Link
                  href={`/products/${order.product_slug}`}
                  className="mt-2 inline-flex h-11 items-center text-sm font-semibold text-ice"
                >
                  بازگشت به محصول
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        <aside className="glass h-fit rounded-[28px] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <span className="grid size-9 place-items-center rounded-[12px] bg-ice/10 text-ice">
              <ReceiptText className="size-[18px]" aria-hidden />
            </span>
            خلاصه سفارش
          </h2>
          <dl className="mt-5 space-y-3.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">مبلغ</dt>
              <dd className="tabular font-bold text-ink">{formatToman(order.amount_irr)} تومان</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">روش پرداخت</dt>
              <dd className="text-ink">{methodLabels[order.payment_method] ?? order.payment_method}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">تاریخ ثبت</dt>
              <dd className="text-ink">{formatDateTime(order.created_at)}</dd>
            </div>
            {order.paid_at ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">تاریخ پرداخت</dt>
                <dd className="text-ink">{formatDateTime(order.paid_at)}</dd>
              </div>
            ) : null}
            {order.expires_at ? (
              <div className="flex items-center justify-between gap-3 border-t border-[var(--separator)] pt-3.5">
                <dt className="flex items-center gap-1.5 text-ink-muted">
                  <Clock className="size-3.5" aria-hidden /> پایان گارانتی
                </dt>
                <dd className="text-ink">{formatDateTime(order.expires_at)}</dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-5 flex items-start gap-2 border-t border-[var(--separator)] pt-4 text-xs leading-6 text-ink-faint">
            <CreditCard className="mt-0.5 size-4 shrink-0 text-ice" aria-hidden />
            اطلاعات اکانت فقط برای شما نمایش داده می‌شود و در اختیار کسی دیگر قرار نمی‌گیرد.
          </p>
        </aside>
      </div>
    </div>
  );
}
