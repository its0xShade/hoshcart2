"use client";

import { useRouter } from "next/navigation";
import { Bell, CreditCard, RefreshCw, Wallet, XCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { formatToman } from "@/lib/format";
import type { Order, User } from "@/lib/types";

export function OrderActions({ order, user }: { order: Order; user: User }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const pendingPayment = order.payments.find((p) => p.status === "pending" && p.payment_url);

  useEffect(() => {
    if (order.status !== "pending_payment") return;
    const timer = setInterval(async () => {
      try {
        const fresh = await api.order(order.id);
        if (fresh.status !== order.status) router.refresh();
      } catch {
        /* ignore polling errors */
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [order.id, order.status, router]);

  async function cancel() {
    setBusy("cancel");
    try {
      await api.cancelOrder(order.id);
      toast("سفارش لغو شد", "success");
      router.refresh();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "لغو سفارش ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  async function renew(method: "wallet" | "rial" | "crypto") {
    setBusy(method);
    try {
      const result = await api.renew(order.id, method);
      if (result.payment?.payment_url) {
        window.location.href = result.payment.payment_url;
        return;
      }
      toast("اشتراک با موفقیت تمدید شد", "success");
      router.refresh();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "تمدید ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  if (order.status === "pending_payment") {
    return (
      <div className="glass-strong rounded-[24px] p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink">تکمیل پرداخت</h2>
        <p className="mt-2 text-[13px] leading-7 text-ink-muted">
          اکانت انتخابی شما تا ۱۵ دقیقه رزرو شده است. پس از پرداخت، اکانت بلافاصله تحویل داده می‌شود.
        </p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          {pendingPayment?.payment_url ? (
            <Button href={pendingPayment.payment_url} size="lg" className="flex-1">
              <CreditCard className="size-4" aria-hidden />
              پرداخت {formatToman(order.amount_irr)} تومان
            </Button>
          ) : null}
          <Button variant="danger" size="lg" onClick={cancel} loading={busy === "cancel"} className="sm:w-auto">
            <XCircle className="size-4" aria-hidden />
            لغو سفارش
          </Button>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-ink-faint">
          <RefreshCw className="size-3.5" aria-hidden />
          این صفحه وضعیت پرداخت را به‌صورت خودکار بررسی می‌کند.
        </p>
      </div>
    );
  }

  if (order.status === "delivered") {
    const walletOk = user.wallet_balance >= order.amount_irr;
    return (
      <div className="glass-strong rounded-[24px] p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink">تمدید اشتراک</h2>
        <p className="mt-2 text-[13px] leading-7 text-ink-muted">
          با تمدید، مهلت گارانتی همین اکانت به میزان دوره پلن افزایش می‌یابد و نیازی به دریافت اکانت جدید نیست.
        </p>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          <Button onClick={() => renew("wallet")} loading={busy === "wallet"} disabled={!walletOk} variant="secondary">
            <Wallet className="size-4" aria-hidden />
            کیف پول
          </Button>
          <Button onClick={() => renew("rial")} loading={busy === "rial"} variant="secondary">
            <CreditCard className="size-4" aria-hidden />
            درگاه ریالی
          </Button>
          <Button onClick={() => renew("crypto")} loading={busy === "crypto"} variant="secondary">
            <RefreshCw className="size-4" aria-hidden />
            کریپتو
          </Button>
        </div>
        {!walletOk ? (
          <p className="mt-3 text-[11px] text-amber">موجودی کیف پول برای تمدید کافی نیست؛ از درگاه یا کریپتو استفاده کنید.</p>
        ) : null}
        <p className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-[11.5px] leading-6 text-ink-faint">
          <Bell className="mt-0.5 size-3.5 shrink-0 text-ice" aria-hidden />
          یادآوری تمدید ۳ روز قبل از انقضا به ایمیل و تلگرام شما ارسال می‌شود.
        </p>
      </div>
    );
  }

  return null;
}
