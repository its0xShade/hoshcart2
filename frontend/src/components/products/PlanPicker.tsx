"use client";

import { useRouter } from "next/navigation";
import { Check, CreditCard, Headset, KeyRound, ShieldCheck, ShoppingBag, Tag, Wallet, X, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { BiDiText } from "@/components/ui/BiDi";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatToman, formatUsd, usdFromIrr } from "@/lib/format";
import type { Plan, Rate, User } from "@/lib/types";

type Method = "rial" | "bnpl" | "crypto" | "wallet";

const BNPL_MIN_IRR = 10_000_000;

const methods: { id: Method; title: string; subtitle: string; icon: typeof CreditCard; ltrSubtitle?: boolean }[] = [
  { id: "rial", title: "پرداخت ریالی", subtitle: "درگاه امن زرین‌پال", icon: CreditCard },
  { id: "bnpl", title: "پرداخت اقساطی (۴ قسطه)", subtitle: "بدون ضامن با دیجی‌پی / ترب‌پی", icon: Tag },
  { id: "crypto", title: "پرداخت کریپتو", subtitle: "USDT (TRC20) · TON", icon: Zap, ltrSubtitle: true },
  { id: "wallet", title: "کیف پول هوش کارت", subtitle: "پرداخت آنی از موجودی", icon: Wallet },
];

const STORAGE_PREFIX = "hoosh-plan-";

function discountOf(plan: Plan) {
  if (!plan.compare_at_price_irr || plan.compare_at_price_irr <= plan.price_irr) return 0;
  return Math.round((1 - plan.price_irr / plan.compare_at_price_irr) * 100);
}

export function PlanPicker({
  plans,
  user,
  slug,
  rate = null,
  productMeta,
}: {
  plans: Plan[];
  user: User | null;
  slug: string;
  rate?: Rate | null;
  productMeta?: { name: string; brand: string; accent: string };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { addItem } = useCart();
  const available = useMemo(() => plans.filter((p) => p.is_active), [plans]);
  const defaultPlan = useMemo(() => available.find((p) => p.stock > 0) ?? available[0], [available]);
  const [planId, setPlanId] = useState<string>(defaultPlan?.id ?? "");
  const [method, setMethod] = useState<Method>("rial");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount_irr: number; final_price_irr: number } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const planRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const methodRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (available.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("plan");
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(STORAGE_PREFIX + slug);
    } catch {
      /* storage may be unavailable */
    }
    const candidate = [fromUrl, stored].find((id) => id && available.some((p) => p.id === id && p.stock > 0));
    if (candidate) setPlanId(candidate);
  }, [available, slug]);

  const selected = available.find((p) => p.id === planId) ?? defaultPlan;
  const effectivePriceIrr = appliedPromo ? appliedPromo.final_price_irr : (selected?.price_irr ?? 0);
  const bnplOk = effectivePriceIrr >= BNPL_MIN_IRR;
  const bestValueId = useMemo(() => {
    if (available.length < 2) return null;
    return [...available].sort((a, b) => a.price_irr / a.duration_days - b.price_irr / b.duration_days)[0]?.id ?? null;
  }, [available]);

  const walletOk = user ? user.wallet_balance >= effectivePriceIrr : false;

  useEffect(() => {
    try {
      const welcome = localStorage.getItem("hoosh-welcome-promo");
      if (welcome && !promoInput) setPromoInput(welcome);
    } catch {
      /* ignore */
    }
  }, [promoInput]);

  useEffect(() => {
    if (method === "wallet" && !walletOk) setMethod("rial");
    if (method === "bnpl" && !bnplOk) setMethod("rial");
  }, [method, walletOk, bnplOk]);

  function choosePlan(id: string) {
    setPlanId(id);
    setAppliedPromo(null);
    try {
      sessionStorage.setItem(STORAGE_PREFIX + slug, id);
    } catch {
      /* storage may be unavailable */
    }
  }

  async function applyPromo() {
    if (!selected || !promoInput.trim()) return;
    setPromoLoading(true);
    try {
      const res = await api.validatePromo(promoInput.trim(), selected.id);
      setAppliedPromo({
        code: res.code,
        discount_irr: res.discount_irr,
        final_price_irr: res.final_price_irr,
      });
      toast(`کد تخفیف ${res.code} اعمال شد`, "success");
    } catch (error) {
      setAppliedPromo(null);
      toast(error instanceof ApiError ? error.message : "کد تخفیف معتبر نیست", "error");
    } finally {
      setPromoLoading(false);
    }
  }

  function onPlanKeyDown(event: React.KeyboardEvent, index: number) {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const forward = event.key === "ArrowDown" || event.key === "ArrowLeft";
    let next = index;
    for (let i = 0; i < available.length; i += 1) {
      next = (next + (forward ? 1 : -1) + available.length) % available.length;
      if (available[next].stock > 0) break;
    }
    const target = available[next];
    if (target && target.stock > 0) {
      choosePlan(target.id);
      planRefs.current[target.id]?.focus();
    }
  }

  function onMethodKeyDown(event: React.KeyboardEvent, index: number) {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const forward = event.key === "ArrowDown" || event.key === "ArrowLeft";
    let next = index;
    for (let i = 0; i < methods.length; i += 1) {
      next = (next + (forward ? 1 : -1) + methods.length) % methods.length;
      if (!(methods[next].id === "wallet" && !walletOk)) break;
    }
    const target = methods[next];
    if (target && !(target.id === "wallet" && !walletOk)) {
      setMethod(target.id);
      methodRefs.current[target.id]?.focus();
    }
  }

  async function buy() {
    if (!selected) return;
    if (!user) {
      try {
        sessionStorage.setItem(STORAGE_PREFIX + slug, selected.id);
      } catch {
        /* storage may be unavailable */
      }
      router.push(`/login?next=${encodeURIComponent(`/products/${slug}?plan=${selected.id}`)}`);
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
    setConfirmOpen(true);
  }

  async function confirmOrder() {
    if (!selected) return;
    setLoading(true);
    try {
      const result = await api.createOrder(selected.id, method, undefined, appliedPromo?.code);
      if (appliedPromo) {
        try {
          localStorage.removeItem("hoosh-welcome-promo");
        } catch {
          /* ignore */
        }
      }
      if (result.payment?.payment_url) {
        window.location.href = result.payment.payment_url;
        return;
      }
      setConfirmOpen(false);
      toast("سفارش ثبت شد", "success");
      router.push(`/orders/${result.order.id}`);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "ثبت سفارش ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }

  if (!selected) {
    return (
      <div className="surface rounded-[28px] p-6 text-[15px] text-ink-muted">پلن فعالی برای این محصول وجود ندارد.</div>
    );
  }

  const selectedDiscount = discountOf(selected);
  const outOfStock = selected.stock <= 0;

  return (
    <div id="buy-box" className="glass-strong rim scroll-mt-28 rounded-[28px] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-mint/12 px-2.5 py-1 text-[11px] font-bold text-mint">
          <Zap className="size-3" aria-hidden />
          تحویل آنی زیر ۳۰ ثانیه
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-ice/12 px-2.5 py-1 text-[11px] font-bold text-ice">
          <KeyRound className="size-3" aria-hidden />
          OTP زنده در داشبورد
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
          <ShieldCheck className="size-3 text-mint" aria-hidden />
          گارانتی کامل دوره
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">انتخاب پلن</h2>
        <span className="text-xs text-ink-faint">{faDigits(available.length)} پلن فعال</span>
      </div>

      <div className="mt-4 space-y-2" role="radiogroup" aria-label="انتخاب پلن">
        {available.map((plan, index) => {
          const active = plan.id === selected.id;
          const disabled = plan.stock <= 0;
          const discount = discountOf(plan);
          return (
            <button
              key={plan.id}
              ref={(el) => {
                planRefs.current[plan.id] = el;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              tabIndex={active ? 0 : -1}
              onClick={() => choosePlan(plan.id)}
              onKeyDown={(e) => onPlanKeyDown(e, index)}
              className={`press flex w-full items-center justify-between gap-3 rounded-[18px] border p-3.5 text-right transition-all duration-200 disabled:opacity-45 ${
                active
                  ? "border-[var(--accent)] bg-ice/[0.07] shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_12%,transparent)]"
                  : "border-transparent bg-[var(--surface-2)] hover:bg-[var(--fill)]"
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                    active ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--separator-strong)]"
                  }`}
                  aria-hidden
                >
                  {active ? <Check className="size-3.5" strokeWidth={3} /> : null}
                </span>
                <span>
                  <span className="block text-[15px] font-bold text-ink">{plan.name}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-faint">
                    <span>{faDigits(plan.duration_days)} روز</span>
                    <span aria-hidden>·</span>
                    <span>{plan.stock > 0 ? `${faDigits(plan.stock)} موجود` : "ناموجود"}</span>
                    {plan.id === bestValueId ? (
                      <span className="rounded-full bg-ice/12 px-2 py-0.5 font-bold text-ice">بهترین ارزش</span>
                    ) : null}
                  </span>
                </span>
              </span>
              <span className="shrink-0 text-left">
                <span className="tabular block text-[15px] font-bold text-ink">
                  {formatToman(plan.price_irr)} <span className="text-xs font-medium text-ink-muted">تومان</span>
                </span>
                {discount > 0 || plan.compare_at_price_irr ? (
                  <span className="mt-0.5 flex items-center justify-end gap-1.5">
                    {discount > 0 ? (
                      <span className="rounded-full bg-mint/12 px-1.5 py-0.5 text-[11px] font-bold text-mint">
                        {faDigits(discount)}٪
                      </span>
                    ) : null}
                    {plan.compare_at_price_irr ? (
                      <span className="tabular text-xs text-ink-faint line-through">
                        {formatToman(plan.compare_at_price_irr)}
                      </span>
                    ) : null}
                  </span>
                ) : null}
                {rate ? (
                  <span className="tabular mt-0.5 block text-[11px] text-ink-faint">
                    ≈ {formatUsd(usdFromIrr(plan.price_irr, rate.usd_toman))} دلار
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <h2 className="mt-7 text-lg font-bold text-ink">روش پرداخت</h2>
      <div className="mt-3 space-y-2" role="radiogroup" aria-label="روش پرداخت">
        {methods.map((item, index) => {
          const active = method === item.id;
          const disabled = (item.id === "wallet" && !walletOk) || (item.id === "bnpl" && !bnplOk);
          const installmentIrr = Math.floor(effectivePriceIrr / 4);
          return (
            <button
              key={item.id}
              ref={(el) => {
                methodRefs.current[item.id] = el;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              tabIndex={active ? 0 : -1}
              onClick={() => setMethod(item.id)}
              onKeyDown={(e) => onMethodKeyDown(e, index)}
              className={`press flex w-full items-center justify-between gap-3 rounded-[18px] border p-3.5 text-right transition-all duration-200 disabled:opacity-55 ${
                active
                  ? "border-[var(--accent)] bg-ice/[0.07]"
                  : "border-transparent bg-[var(--surface-2)] hover:bg-[var(--fill)]"
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-[13px] ${
                    active ? "bg-ice/12 text-ice" : "bg-[var(--surface-2)] text-ink-muted"
                  }`}
                >
                  <item.icon className="size-[18px]" aria-hidden />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold text-ink">{item.title}</span>
                  <span className="mt-0.5 block text-xs text-ink-faint">
                    {item.id === "wallet" && user
                      ? `موجودی: ${formatToman(user.wallet_balance)} تومان`
                      : item.id === "bnpl"
                        ? bnplOk
                          ? `۴ قسط ماهانه ${formatToman(installmentIrr)} تومان بدون ضامن`
                          : `برای خرید بالای ${formatToman(BNPL_MIN_IRR)} تومان`
                        : item.ltrSubtitle
                          ? <bdi dir="ltr">{item.subtitle}</bdi>
                          : <BiDiText text={item.subtitle} />}
                  </span>
                </span>
              </span>
              {item.id === "wallet" && !walletOk ? (
                <span className="shrink-0 text-xs font-medium text-amber">{user ? "موجودی ناکافی" : "نیازمند ورود"}</span>
              ) : item.id === "bnpl" && !bnplOk ? (
                <span className="shrink-0 text-xs font-medium text-ink-faint">ناموجود زیر ۱ میلیون</span>
              ) : active ? (
                <Check className="size-4 shrink-0 text-ice" aria-hidden />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex gap-2">
        <input
          type="text"
          dir="auto"
          value={promoInput}
          onChange={(e) => setPromoInput(e.target.value)}
          placeholder="کد تخفیف (اختیاری)"
          className="field h-11 flex-1 text-sm placeholder:text-right"
        />
        <Button type="button" variant="secondary" onClick={applyPromo} loading={promoLoading} className="h-11 px-4">
          اعمال
        </Button>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--separator)] pt-5">
        <span className="text-sm text-ink-muted">مبلغ قابل پرداخت</span>
        <span className="text-left">
          <span className="tabular block text-2xl font-extrabold text-ink">
            {formatToman(effectivePriceIrr)} <span className="text-sm font-medium text-ink-muted">تومان</span>
          </span>
          {appliedPromo ? (
            <span className="mt-0.5 block text-xs font-semibold text-mint">
              {formatToman(appliedPromo.discount_irr)} تومان تخفیف ({appliedPromo.code})
            </span>
          ) : selectedDiscount > 0 ? (
            <span className="mt-0.5 block text-xs font-semibold text-mint">
              {faDigits(selectedDiscount)}٪ تخفیف نسبت به قیمت قبل
            </span>
          ) : null}
          {rate ? (
            <span className="tabular mt-0.5 block text-xs text-ink-faint">
              معادل {formatUsd(usdFromIrr(effectivePriceIrr, rate.usd_toman))} دلار یا USDT
            </span>
          ) : null}
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        <Button onClick={buy} loading={loading} size="lg" className="w-full" disabled={outOfStock}>
          {outOfStock ? "این پلن ناموجود است" : user ? "پرداخت و تحویل آنی" : "ورود و خرید"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="md"
          className="w-full"
          disabled={outOfStock}
          onClick={() => {
            if (!selected) return;
            addItem({
              planId: selected.id,
              productSlug: slug,
              productName: productMeta?.name ?? slug,
              brand: productMeta?.brand ?? "",
              accent: productMeta?.accent ?? "#0071e3",
              planName: selected.name,
              durationDays: selected.duration_days,
              unitPriceIrr: selected.price_irr,
              compareAtPriceIrr: selected.compare_at_price_irr,
              maxStock: selected.stock,
            });
            toast("به سبد خرید اضافه شد", "success");
          }}
        >
          <ShoppingBag className="size-4" aria-hidden />
          افزودن به سبد خرید
        </Button>
      </div>

      <ul className="mt-5 space-y-2 text-[13px] text-ink-muted">
        <li className="flex items-center gap-2">
          <ShieldCheck className="size-4 shrink-0 text-mint" aria-hidden />
          ضمانت تعویض در کل دوره + بازگشت وجه تا ۲۴ ساعت
        </li>
        <li className="flex items-center gap-2">
          <Zap className="size-4 shrink-0 text-ice" aria-hidden />
          تحویل آنی بلافاصله پس از تأیید پرداخت
        </li>
        <li className="flex items-center gap-2 pt-1">
          <Headset className="size-4 shrink-0 text-ink-faint" aria-hidden />
          <a href="/contact" className="text-xs font-medium text-ink-muted underline decoration-[var(--separator-strong)] underline-offset-4 hover:text-ink">
            سوالی درباره این پلن دارید؟ گفتگو با پشتیبانی
          </a>
        </li>
      </ul>

      {confirmOpen ? (
        <div
          className="fixed inset-0 z-[500] flex items-end justify-center bg-black/45 p-3 backdrop-blur-sm sm:items-center sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="تایید نهایی سفارش"
          onClick={(e) => {
            if (e.target === e.currentTarget && !loading) setConfirmOpen(false);
          }}
        >
          <div className="sheet-blur rim sheet-up w-full max-w-md rounded-[30px] p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold text-ink">تایید نهایی سفارش</h3>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={loading}
                aria-label="بستن"
                className="press grid size-9 place-items-center rounded-full bg-[var(--surface-2)] text-ink-muted hover:text-ink"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-[20px] bg-[var(--surface-2)] p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">پلن انتخابی</span>
                <span className="font-bold text-ink">{selected.name} ({faDigits(selected.duration_days)} روز)</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">روش پرداخت</span>
                <span className="font-semibold text-ink">{methods.find((m) => m.id === method)?.title}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">تحویل</span>
                <span className="font-semibold text-mint">آنی و خودکار (کمتر از ۳۰ ثانیه)</span>
              </div>
              {appliedPromo ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">تخفیف ({appliedPromo.code})</span>
                  <span className="tabular font-semibold text-mint">
                    −{formatToman(appliedPromo.discount_irr)} تومان
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2 border-t border-[var(--separator)] pt-3">
                <span className="font-bold text-ink">مبلغ نهایی</span>
                <span className="tabular text-lg font-extrabold text-ink">
                  {formatToman(effectivePriceIrr)} <span className="text-xs font-medium text-ink-muted">تومان</span>
                </span>
              </div>
              {method === "bnpl" ? (
                <p className="text-xs text-ice">
                  پرداخت در ۴ قسط ماهانه حدود {formatToman(Math.floor(effectivePriceIrr / 4))} تومان بدون ضامن.
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex gap-2.5">
              <Button onClick={confirmOrder} loading={loading} size="lg" className="flex-1">
                تایید و رفتن به پرداخت
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={loading}
                onClick={() => setConfirmOpen(false)}
              >
                انصراف
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
