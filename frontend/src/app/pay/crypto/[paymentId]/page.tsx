import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Coins, ShieldCheck } from "lucide-react";

import { CopyButton } from "@/components/ui/CopyButton";
import { serverFetch } from "@/lib/api";
import { faDigits } from "@/lib/format";

export const metadata: Metadata = { title: "پرداخت کریپتو" };
export const dynamic = "force-dynamic";

type PaymentInfo = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  payload: { network?: string; address?: string; amount?: string; memo?: string };
};

export default async function CryptoPayPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const payment = await serverFetch<PaymentInfo>(`/payments/${paymentId}`);
  if (!payment) notFound();
  const info = payment.payload ?? {};

  return (
    <div className="mx-auto max-w-xl px-5 pt-28 pb-16 sm:pt-36">
      <div className="glass-strong rounded-[28px] p-6 sm:p-8">
        <span className="grid size-11 place-items-center rounded-2xl border border-line bg-surface-soft text-ice">
          <Coins className="size-5" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">پرداخت با کریپتو</h1>
        <p className="mt-2 text-[13px] leading-7 text-ink-muted">
          مبلغ را دقیقاً به آدرس زیر ارسال کنید. پس از تأیید تراکنش، سفارش به‌صورت خودکار تحویل داده می‌شود.
        </p>

        <dl className="mt-6 space-y-3">
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <dt className="text-[11px] text-ink-faint">شبکه</dt>
            <dd className="mt-1 text-sm font-medium text-ink">{info.network ?? payment.currency}</dd>
          </div>
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <dt className="text-[11px] text-ink-faint">مبلغ ({payment.currency})</dt>
            <dd className="ltr-isolate mt-1 flex items-center justify-between gap-3 font-mono text-lg font-semibold text-ink">
              <span>{info.amount ?? payment.amount}</span>
              <CopyButton value={String(info.amount ?? payment.amount)} label="کپی" />
            </dd>
          </div>
          <div className="rounded-2xl border border-line bg-surface-soft p-4">
            <dt className="text-[11px] text-ink-faint">آدرس مقصد</dt>
            <dd className="ltr-isolate mt-1 flex items-center justify-between gap-3 break-all font-mono text-[13px] text-ink">
              <span>{info.address ?? "—"}</span>
              {info.address ? <CopyButton value={info.address} label="کپی" /> : null}
            </dd>
          </div>
          {info.memo ? (
            <div className="rounded-2xl border border-line bg-surface-soft p-4">
              <dt className="text-[11px] text-ink-faint">شناسه پرداخت (Memo)</dt>
              <dd className="ltr-isolate mt-1 flex items-center justify-between gap-3 font-mono text-[13px] text-ink">
                <span>{info.memo}</span>
                <CopyButton value={info.memo} label="کپی" />
              </dd>
            </div>
          ) : null}
        </dl>

        <p className="mt-6 flex items-center gap-2 text-[12px] text-ink-muted">
          <ShieldCheck className="size-4 text-mint" aria-hidden />
          وضعیت فعلی پرداخت: {payment.status === "paid" ? "پرداخت‌شده" : "در انتظار تأیید شبکه"}
        </p>
        <p className="mt-3 text-[11px] leading-6 text-ink-faint">
          پس از ارسال، تراکنش از طریق وب‌هوک تأیید و سفارش شما در داشبورد تحویل داده می‌شود. {faDigits("")}
        </p>
      </div>
    </div>
  );
}
