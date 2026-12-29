"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wallet,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import type { Rate } from "@/lib/types";

type Method = "rial" | "crypto" | "wallet";

const paymentMethods: { id: Method; title: string; subtitle: string; icon: typeof CreditCard; ltrSubtitle?: boolean }[] = [
  { id: "rial", title: "پرداخت ریالی", subtitle: "درگاه امن زرین‌پال", icon: CreditCard },
  { id: "crypto", title: "پرداخت کریپتو", subtitle: "USDT (TRC20) · TON", icon: Zap, ltrSubtitle: true },
  { id: "wallet", title: "کیف پول هوش کارت", subtitle: "پرداخت آنی از موجودی", icon: Wallet },
];

export function CartView() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const { items, count, subtotalIrr, hydrated, setQuantity, removeItem, clearCart, syncFromCatalog } = useCart();
  const [rate, setRate] = useState<Rate | null>(null);
  const [method, setMethod] = useState<Method>("rial");
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setSyncing(true);
    Promise.all([api.products().catch(() => null), api.rate().catch(() => null)])
      .then(([products, liveRate]) => {
        if (!active) return;
        if (products) syncFromCatalog(products);
        if (liveRate) setRate(liveRate);
      })
      .finally(() => {
        if (active) setSyncing(false);
      });
    return () => {
      active = false;
    };
  }, [syncFromCatalog]);

  const walletOk = user ? user.wallet_balance >= subtotalIrr : false;
  const hasOutOfStock = items.some((i) => i.maxStock <= 0);
  const isSingleItem = count === 1;

  useEffect(() => {
    if (method === "wallet" && !walletOk) setMethod("rial");
  }, [method, walletOk]);

  async function checkout() {
    setError(null);
    if (items.length === 0) return;

    if (!user) {
      router.push(`/login?next=${encodeURIComponent("/cart")}`);
      return;
    }

    if (hasOutOfStock) {
      setError("یکی از اقلام سبد خرید ناموجود شده است؛ لطفاً آن را حذف کنید.");
      return;
    }

    if (method === "wallet" && !walletOk) {
      setError("موجودی کیف پول برای پرداخت کل سبد خرید کافی نیست.");
      return;
    }

    setLoading(true);
    const createdOrderIds: string[] = [];
    let redirectUrl: string | null = null;

    try {
      for (const item of items) {
        for (let i = 0; i < item.quantity; i += 1) {
          const result = await api.createOrder(item.planId, method);
          createdOrderIds.push(result.order.id);
          removeItem(item.planId);
          if (result.payment?.payment_url && !redirectUrl) {
            redirectUrl = result.payment.payment_url;
          }
          if (redirectUrl && items.length === 1 && item.quantity === 1) {
            window.location.href = redirectUrl;
            return;
          }
        }
      }

      if (createdOrderIds.length === 1) {
        if (redirectUrl) {
          window.location.href = redirectUrl;
          return;
        }
        toast("سفارش شما ثبت شد", "success");
        router.push(`/orders/${createdOrderIds[0]}`);
        return;
      }

      toast(`${faDigits(createdOrderIds.length)} سفارش ثبت شد`, "success");
      router.push("/dashboard/orders");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "ثبت سفارش ناموفق بود؛ لطفاً دوباره تلاش کنید.";
      setError(message);
      toast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="mt-10 grid gap-6 lg:grid-cols-[1.5fr_0.9fr]">
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="surface h-32 animate-pulse rounded-[26px]" />
          ))}
        </div>
        <div className="surface h-72 animate-pulse rounded-[28px]" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="glass-strong rim mt-10 flex flex-col items-center rounded-[32px] px-6 py-16 text-center">
        <span className="grid size-16 place-items-center rounded-[22px] bg-[var(--surface-2)] text-ink-muted">
          <ShoppingBag className="size-7" aria-hidden />
        </span>
        <h2 className="mt-5 text-2xl font-extrabold text-ink">سبد خرید شما خالی است</h2>
        <p className="mt-2 max-w-md text-[15px] leading-8 text-ink-muted">
          اکانت‌های هوش مصنوعی مورد نظرتان را انتخاب کنید و یکجا سفارش دهید.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button href="/products" size="lg">
            مشاهده محصولات
            <ArrowLeft className="size-4" aria-hidden />
          </Button>
          <Button href="/finder" variant="secondary" size="lg">
            <Sparkles className="size-4 text-ice" aria-hidden />
            انتخاب هوشمند ابزار
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_0.9fr] lg:items-start">
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <p className="text-sm font-semibold text-ink-muted">
            {faDigits(count)} اکانت در سبد خرید
            {syncing ? <span className="ms-2 text-xs text-ink-faint">(در حال به‌روزرسانی قیمت…)</span> : null}
          </p>
          <button
            type="button"
            onClick={() => {
              clearCart();
              toast("سبد خرید خالی شد", "info");
            }}
            className="text-xs font-medium text-ink-faint transition-colors hover:text-rose"
          >
            خالی کردن سبد
          </button>
        </div>

        {items.map((item) => {
          const lineTotal = item.unitPriceIrr * item.quantity;
          const outOfStock = item.maxStock <= 0;
          const hasDiscount = item.compareAtPriceIrr && item.compareAtPriceIrr > item.unitPriceIrr;
          return (
            <article
              key={item.planId}
              className="surface rim flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <span
                  className="grid size-14 shrink-0 place-items-center rounded-[18px] text-white shadow-sm"
                  style={{ background: item.accent || "#0071e3" }}
                >
                  <BrandMark brand={item.brand} accent="#ffffff" className="size-7" />
                </span>
                <div className="min-w-0">
                  <p className="ltr-isolate text-right text-xs font-semibold text-ink-faint">{item.brand}</p>
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="mt-0.5 block text-lg font-extrabold text-ink transition-colors hover:text-ice"
                  >
                    <bdi dir="ltr">{item.productName}</bdi>
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                    <span>{item.planName}</span>
                    <span aria-hidden>·</span>
                    <span>{faDigits(item.durationDays)} روزه</span>
                    <span aria-hidden>·</span>
                    {outOfStock ? (
                      <span className="font-bold text-rose">ناموجود</span>
                    ) : (
                      <span className="font-medium text-mint">{faDigits(item.maxStock)} موجود</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[var(--separator)] pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <div className="text-right sm:text-left">
                  <p className="tabular text-lg font-extrabold text-ink">
                    {formatToman(lineTotal)}{" "}
                    <span className="text-xs font-medium text-ink-muted">تومان</span>
                  </p>
                  {hasDiscount ? (
                    <p className="tabular text-xs text-ink-faint line-through">
                      {formatToman(item.compareAtPriceIrr! * item.quantity)} تومان
                    </p>
                  ) : rate ? (
                    <p className="tabular text-xs text-ink-faint">
                      ≈ {formatUsd(usdFromIrr(lineTotal, rate.usd_toman))} دلار
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex h-10 items-center rounded-full border border-[var(--separator)] bg-[var(--surface-2)] p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity(item.planId, item.quantity - 1)}
                      aria-label="کاهش تعداد"
                      className="press grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-[var(--card-bg)]"
                    >
                      <Minus className="size-3.5" aria-hidden />
                    </button>
                    <span className="tabular min-w-7 text-center text-sm font-bold text-ink">
                      {faDigits(item.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(item.planId, item.quantity + 1)}
                      disabled={outOfStock || item.quantity >= item.maxStock}
                      aria-label="افزایش تعداد"
                      className="press grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-[var(--card-bg)] disabled:opacity-40"
                    >
                      <Plus className="size-3.5" aria-hidden />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      removeItem(item.planId);
                      toast(`${item.productName} از سبد حذف شد`, "info");
                    }}
                    aria-label={`حذف ${item.productName}`}
                    className="press grid size-10 place-items-center rounded-full bg-rose/10 text-rose transition-colors hover:bg-rose/18"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <aside className="glass-strong rim sticky top-28 rounded-[28px] p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-ink">خلاصه سفارش</h2>

        <div className="mt-4 space-y-2" role="radiogroup" aria-label="روش پرداخت">
          {paymentMethods.map((item) => {
            const active = method === item.id;
            const disabled = item.id === "wallet" && !walletOk;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => setMethod(item.id)}
                className={`press flex w-full items-center justify-between gap-3 rounded-[18px] border p-3 text-right transition-colors disabled:opacity-55 ${
                  active
                    ? "border-[var(--accent)] bg-ice/[0.08]"
                    : "border-transparent bg-[var(--surface-2)] hover:bg-[var(--fill)]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-[12px] ${
                      active ? "bg-ice/14 text-ice" : "bg-[var(--card-bg)] text-ink-muted"
                    }`}
                  >
                    <item.icon className="size-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-ink">{item.title}</span>
                    <span className="block text-[11px] text-ink-faint">
                      {item.id === "wallet" && user ? (
                        `موجودی: ${formatToman(user.wallet_balance)} تومان`
                      ) : item.ltrSubtitle ? (
                        <bdi dir="ltr">{item.subtitle}</bdi>
                      ) : (
                        item.subtitle
                      )}
                    </span>
                  </span>
                </span>
                {item.id === "wallet" && !walletOk ? (
                  <span className="shrink-0 text-[11px] font-medium text-amber">
                    {user ? "ناکافی" : "نیازمند ورود"}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <dl className="mt-5 space-y-2.5 border-t border-[var(--separator)] pt-5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-muted">تعداد کل</dt>
            <dd className="tabular font-semibold text-ink">{faDigits(count)} عدد</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-muted">زمان تحویل</dt>
            <dd className="font-semibold text-mint">آنی (کمتر از ۳۰ ثانیه)</dd>
          </div>
          <div className="flex items-baseline justify-between gap-2 border-t border-[var(--separator)] pt-3">
            <dt className="font-bold text-ink">مبلغ قابل پرداخت</dt>
            <dd className="text-left">
              <span className="tabular block text-2xl font-extrabold text-ink">
                {formatToman(subtotalIrr)}{" "}
                <span className="text-xs font-medium text-ink-muted">تومان</span>
              </span>
              {rate ? (
                <span className="tabular block text-xs text-ink-faint">
                  ≈ {formatUsd(usdFromIrr(subtotalIrr, rate.usd_toman))} دلار
                </span>
              ) : null}
            </dd>
          </div>
        </dl>

        {!isSingleItem ? (
          <p className="mt-4 rounded-[14px] bg-ice/10 px-3.5 py-2.5 text-xs leading-6 text-ink-muted">
            سفارش‌های چندعددی به‌صورت مجزا در داشبورد ثبت می‌شوند تا برای هر اکانت کد ورود (OTP) و گارانتی اختصاصی داشته باشید.
          </p>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-[14px] bg-rose/10 px-3.5 py-2.5 text-xs font-medium text-rose" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          onClick={checkout}
          loading={loading}
          disabled={hasOutOfStock}
          size="lg"
          className="mt-5 w-full"
        >
          {user ? (isSingleItem ? "ادامه و پرداخت" : "ثبت سفارش‌های سبد خرید") : "ورود و تکمیل خرید"}
          <ArrowLeft className="size-4" aria-hidden />
        </Button>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-faint">
          <ShieldCheck className="size-4 text-mint" aria-hidden />
          گارانتی تعویض واقعی در طول دوره اشتراک
        </p>
      </aside>
    </div>
  );
}
