"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CreditCard, ShieldCheck, Wallet, Zap } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import type { Plan, Rate, User } from "@/lib/types";

type Method = "rial" | "crypto" | "wallet";

const methods: { id: Method; title: string; subtitle: string; icon: typeof CreditCard }[] = [
  { id: "rial", title: "پرداخت ریالی", subtitle: "درگاه امن زرین‌پال", icon: CreditCard },
  { id: "crypto", title: "پرداخت کریپتو", subtitle: "USDT (TRC20) یا TON", icon: Zap },
  { id: "wallet", title: "کیف پول هوش کارت", subtitle: "پرداخت آنی از موجودی", icon: Wallet },
];

export function PlanPicker({ plans, user, slug, rate = null }: { plans: Plan[]; user: User | null; slug: string; rate?: Rate | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const available = plans.filter((p) => p.is_active);
  const [planId, setPlanId] = useState<string>(available[0]?.id ?? "");
  const [method, setMethod] = useState<Method>("rial");
  const [loading, setLoading] = useState(false);

  const selected = available.find((p) => p.id === planId) ?? available[0];
  const bestValueId = useMemo(() => {
    if (available.length < 2) return null;
    return [...available].sort((a, b) => a.price_irr / a.duration_days - b.price_irr / b.duration_days)[0]?.id ?? null;
  }, [available]);

  const walletOk = user ? user.wallet_balance >= (selected?.price_irr ?? 0) : false;

  async function buy() {
    if (!selected) return;
    if (!user) {
      router.push(`/login?next=/products/${slug}`);
      return;
    }
    if (selected.stock <= 0) {
      toast("موجودی این پلن تمام شده است", "error");
      return;
    }
    if (method === "wallet" && !walletOk) {
      toast("موجودی کیف پول کافی نیست", "error");
      return;
    }
    setLoading(true);
    try {
      const result = await api.createOrder(selected.id, method);
      if (result.payment?.payment_url) {
        window.location.href = result.payment.payment_url;
        return;
      }
      toast("سفارش ثبت شد", "success");
      router.push(`/orders/${result.order.id}`);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "ثبت سفارش ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }

  if (!selected) {
    return <div className="glass rounded-[24px] p-6 text-sm text-ink-muted">پلن فعالی برای این محصول وجود ندارد.</div>;
  }

  return (
    <div className="glass-strong rounded-[26px] p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-ink">انتخاب پلن</h2>
      <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="انتخاب پلن">
        {available.map((plan) => {
          const active = plan.id === selected.id;
          const disabled = plan.stock <= 0;
          return (
            <button
              key={plan.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => setPlanId(plan.id)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-right transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45 ${
                active ? "border-ice/50 bg-ice/[0.08] shadow-[0_0_0_1px_rgba(125,211,252,0.15)]" : "border-line bg-surface-soft hover:border-line-strong"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-5 place-items-center rounded-full border transition-colors ${active ? "border-ice bg-ice text-on-ice" : "border-line-strong"}`}
                  aria-hidden
                >
                  {active ? <Check className="size-3" strokeWidth={3} /> : null}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">{plan.name}</p>
                  <p className="mt-0.5 text-[11px] text-ink-faint">
                    {faDigits(plan.duration_days)} روز · {plan.stock > 0 ? `${faDigits(plan.stock)} موجود` : "ناموجود"}
                    {plan.id === bestValueId ? <span className="ms-2 text-ice">بهترین ارزش</span> : null}
                  </p>
                </div>
              </div>
              <div className="text-left">
                <p className="tabular text-sm font-semibold text-ink">{formatToman(plan.price_irr)} تومان</p>
                {plan.compare_at_price_irr ? (
                  <p className="tabular text-[11px] text-ink-faint line-through">{formatToman(plan.compare_at_price_irr)}</p>
                ) : null}
                {rate ? (
                  <p className="tabular mt-0.5 text-[10.5px] text-ink-faint">
                    ≈ {formatUsd(usdFromIrr(plan.price_irr, rate.usd_toman))} دلار
                  </p>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      <h2 className="mt-6 text-sm font-semibold text-ink">روش پرداخت</h2>
      <div className="mt-3 grid gap-2.5" role="radiogroup" aria-label="روش پرداخت">
        {methods.map((item) => {
          const active = method === item.id;
          const disabled = item.id === "wallet" && !walletOk;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setMethod(item.id)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right transition-all duration-200 ${
                active ? "border-ice/50 bg-ice/[0.08]" : "border-line bg-surface-soft hover:border-line-strong"
              }`}
            >
              <span className="flex items-center gap-3">
                <item.icon className={`size-4 ${active ? "text-ice" : "text-ink-muted"}`} aria-hidden />
                <span>
                  <span className="block text-[13px] font-medium text-ink">{item.title}</span>
                  <span className="mt-0.5 block text-[11px] text-ink-faint">
                    {item.id === "wallet" && user
                      ? `موجودی: ${formatToman(user.wallet_balance)} تومان`
                      : item.subtitle}
                  </span>
                </span>
              </span>
              {item.id === "wallet" && !walletOk ? (
                <span className="text-[10px] text-amber">موجودی ناکافی</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-line pt-5">
        <span className="text-[13px] text-ink-muted">مبلغ قابل پرداخت</span>
        <span className="text-left">
          <span className="tabular block text-xl font-bold text-ink">
            {formatToman(selected.price_irr)} <span className="text-xs font-normal text-ink-muted">تومان</span>
          </span>
          {rate ? (
            <span className="tabular mt-0.5 block text-[11px] text-ink-faint">
              معادل {formatUsd(usdFromIrr(selected.price_irr, rate.usd_toman))} دلار / USDT
            </span>
          ) : null}
        </span>
      </div>

      <Button onClick={buy} loading={loading} size="lg" className="mt-4 w-full">
        {user ? "پرداخت و تحویل آنی" : "ورود و خرید"}
        <ArrowLeft className="size-4" aria-hidden />
      </Button>

      <ul className="mt-4 space-y-2 text-[11px] text-ink-faint">
        <li className="flex items-center gap-2">
          <ShieldCheck className="size-3.5 text-mint" aria-hidden /> گارانتی تعویض در طول دوره اشتراک
        </li>
        <li className="flex items-center gap-2">
          <Zap className="size-3.5 text-ice" aria-hidden /> تحویل آنی بلافاصله پس از تأیید پرداخت
        </li>
      </ul>
    </div>
  );
}
