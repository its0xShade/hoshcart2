"use client";

import { CreditCard, Zap } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatToman } from "@/lib/format";

const presets = [100_000, 300_000, 500_000, 1_000_000];

function toEnglishDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d]/g, "");
}

export function TopupForm() {
  const { toast } = useToast();
  const [amountToman, setAmountToman] = useState<number>(300_000);
  const [custom, setCustom] = useState("");
  const [gateway, setGateway] = useState<"rial" | "crypto">("rial");
  const [loading, setLoading] = useState(false);

  const amount = custom ? Number(toEnglishDigits(custom)) || 0 : amountToman;

  async function submit() {
    if (amount < 10_000) {
      toast("حداقل مبلغ شارژ ۱۰٬۰۰۰ تومان است", "error");
      return;
    }
    setLoading(true);
    try {
      const payment = await api.topup(amount * 10, gateway);
      if (payment.payment_url) {
        window.location.href = payment.payment_url;
        return;
      }
      toast("درخواست شارژ ثبت شد", "success");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "شارژ کیف پول ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="surface rounded-[28px] p-5 sm:p-6">
      <h2 className="text-base font-bold text-ink">شارژ کیف پول</h2>
      <p className="mt-1.5 text-[13px] text-ink-muted">موجودی کیف پول برای خرید و تمدید آنی استفاده می‌شود.</p>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {presets.map((preset) => {
          const active = !custom && amountToman === preset;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setAmountToman(preset);
                setCustom("");
              }}
              className={`press h-11 rounded-full px-3 text-sm transition-all duration-200 ${
                active
                  ? "bg-[var(--accent)] font-bold text-white shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                  : "bg-[var(--surface-2)] font-medium text-ink-muted hover:text-ink"
              }`}
            >
              <span className="tabular">{formatToman(preset * 10)}</span>
              <span className="ms-1 text-xs opacity-75">تومان</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <label htmlFor="custom-amount" className="mb-1.5 block text-sm font-medium text-ink-muted">
          مبلغ دلخواه (تومان)
        </label>
        <input
          id="custom-amount"
          inputMode="numeric"
          value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/[^\d۰-۹٠-٩]/g, ""))}
          placeholder="مثلاً ۲۵۰۰۰۰"
          className="field tabular"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="درگاه پرداخت">
        <button
          type="button"
          role="radio"
          aria-checked={gateway === "rial"}
          onClick={() => setGateway("rial")}
          className={`press flex items-center gap-2.5 rounded-[18px] border p-3.5 text-right transition-all duration-200 ${
            gateway === "rial"
              ? "border-[var(--accent)] bg-ice/[0.07]"
              : "border-transparent bg-[var(--surface-2)] hover:bg-[var(--fill)]"
          }`}
        >
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-[13px] ${
              gateway === "rial" ? "bg-ice/12 text-ice" : "bg-[var(--surface-2)] text-ink-muted"
            }`}
          >
            <CreditCard className="size-[18px]" aria-hidden />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink">درگاه ریالی</span>
            <span className="block text-xs text-ink-faint">زرین‌پال</span>
          </span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={gateway === "crypto"}
          onClick={() => setGateway("crypto")}
          className={`press flex items-center gap-2.5 rounded-[18px] border p-3.5 text-right transition-all duration-200 ${
            gateway === "crypto"
              ? "border-[var(--accent)] bg-ice/[0.07]"
              : "border-transparent bg-[var(--surface-2)] hover:bg-[var(--fill)]"
          }`}
        >
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-[13px] ${
              gateway === "crypto" ? "bg-ice/12 text-ice" : "bg-[var(--surface-2)] text-ink-muted"
            }`}
          >
            <Zap className="size-[18px]" aria-hidden />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink">کریپتو</span>
            <span className="block text-xs text-ink-faint">USDT / TON</span>
          </span>
        </button>
      </div>

      <Button onClick={submit} loading={loading} size="lg" className="mt-5 w-full">
        پرداخت {faDigits(formatToman(amount * 10))} تومان
      </Button>
    </div>
  );
}
