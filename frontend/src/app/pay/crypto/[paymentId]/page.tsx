import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { PaymentPoller } from "@/components/orders/PaymentPoller";
import { ReservationTimer } from "@/components/orders/ReservationTimer";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { getToken } from "@/lib/auth";

export const metadata: Metadata = { title: "پرداخت کریپتو", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type PaymentInfo = {
  id: string;
  order_id?: string | null;
  status: string;
  amount: number;
  currency: string;
  created_at?: string;
  payload: { network?: string; address?: string; amount?: string; memo?: string };
};

export default async function CryptoPayPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const token = await getToken();
  if (!token) redirect(`/login?next=${encodeURIComponent(`/pay/crypto/${paymentId}`)}`);
  const payment = await serverFetch<PaymentInfo>(`/payments/${paymentId}`, { token });
  if (!payment) notFound();
  const info = payment.payload ?? {};
  const paid = payment.status === "paid";
  const displayAmount =
    info.amount ??
    (["USDT", "TON"].includes(payment.currency)
      ? (payment.amount / 100).toFixed(2)
      : String(payment.amount));

  return (
    <div className="mx-auto max-w-xl px-5 pb-16 pt-28 sm:pt-36">
      <PaymentPoller active={!paid} />
      <div className="glass-strong rim rounded-[32px] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[length:var(--text-title)] font-extrabold text-ink">پرداخت با کریپتو</h1>
          <StatusPill tone={paid ? "mint" : "amber"} dot pulse={!paid}>
            {paid ? "پرداخت‌شده" : "در انتظار تأیید شبکه"}
          </StatusPill>
        </div>
        <p className="mt-2 text-sm leading-7 text-ink-muted">
          مبلغ را دقیقاً به آدرس زیر ارسال کنید. پس از تأیید تراکنش، سفارش به‌صورت خودکار تحویل داده می‌شود.
        </p>

        {!paid && payment.created_at ? (
          <div className="mt-4">
            <ReservationTimer createdAt={payment.created_at} />
          </div>
        ) : null}

        <dl className="mt-6 space-y-2.5">
          <div className="rounded-[18px] bg-[var(--surface-2)] p-4">
            <dt className="text-xs text-ink-faint">شبکه</dt>
            <dd className="mt-1 text-sm font-bold text-ink">{info.network ?? payment.currency}</dd>
          </div>
          <div className="rounded-[18px] bg-[var(--surface-2)] p-4">
            <dt className="text-xs text-ink-faint">مبلغ ({payment.currency})</dt>
            <dd className="ltr-isolate mt-1 flex items-center justify-between gap-3 font-mono text-lg font-bold text-ink">
              <span>{displayAmount}</span>
              <CopyButton value={displayAmount} label="کپی" />
            </dd>
          </div>
          <div className="rounded-[18px] bg-[var(--surface-2)] p-4">
            <dt className="text-xs text-ink-faint">آدرس مقصد</dt>
            <dd className="ltr-isolate mt-1 flex items-center justify-between gap-3 break-all font-mono text-sm text-ink">
              <span>{info.address ?? "ثبت نشده"}</span>
              {info.address ? <CopyButton value={info.address} label="کپی" /> : null}
            </dd>
          </div>
          {info.memo ? (
            <div className="rounded-[18px] bg-[var(--surface-2)] p-4">
              <dt className="text-xs text-ink-faint">شناسه پرداخت (Memo)</dt>
              <dd className="ltr-isolate mt-1 flex items-center justify-between gap-3 font-mono text-sm text-ink">
                <span>{info.memo}</span>
                <CopyButton value={info.memo} label="کپی" />
              </dd>
            </div>
          ) : null}
        </dl>

        <p className="mt-6 flex items-center gap-2 text-[13px] text-ink-muted">
          <ShieldCheck className="size-4 text-mint" aria-hidden />
          وضعیت فعلی پرداخت: {paid ? "پرداخت‌شده" : "در انتظار تأیید شبکه"}
        </p>
        <p className="mt-2 text-xs leading-6 text-ink-faint">
          پس از ارسال، تراکنش از طریق وب‌هوک تأیید و سفارش شما در داشبورد تحویل داده می‌شود. این صفحه وضعیت را
          به‌صورت خودکار بررسی می‌کند.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {paid && payment.order_id ? (
            <Button href={`/orders/${payment.order_id}`}>
              مشاهده و تحویل اکانت
              <ArrowLeft className="size-4" aria-hidden />
            </Button>
          ) : null}
          {!paid && info.network === "TON" && info.address ? (
            <Button
              variant="secondary"
              href={`ton://transfer/${info.address}${info.memo ? `?text=${encodeURIComponent(info.memo)}` : ""}`}
            >
              بازکردن در کیف پول TON
            </Button>
          ) : null}
          <Link
            href="/dashboard/orders"
            className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-ice"
          >
            <ArrowLeft className="size-4" aria-hidden />
            بازگشت به سفارش‌ها
          </Link>
        </div>
      </div>
    </div>
  );
}
