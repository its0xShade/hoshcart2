"use client";

import { CreditCard, Zap } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatToman } from "@/lib/format";

const presets = [100_000, 300_000, 500_000, 1_000_000];

export function TopupForm() {
  const { toast } = useToast();
  const [amountToman, setAmountToman] = useState<number>(300_000);
  const [custom, setCustom] = useState("");
  const [gateway, setGateway] = useState<"rial" | "crypto">("rial");
  const [loading, setLoading] = useState(false);

  const amount = custom ? Number(custom.replace(/[^\d]/g, "")) || 0 : amountToman;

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
    <div className="glass-strong rounded-[24px] p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-ink">شارژ کیف پول</h2>
      <p className="mt-1.5 text-[12px] text-ink-muted">موجودی کیف پول برای خرید و تمدید آنی استفاده می‌شود.</p>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {presets.map((preset) => {
          const active = !custom && amountToman === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setAmountToman(preset);
                setCustom("");
              }}
              className={`cursor-pointer rounded-xl border px-3 py-2.5 text-[13px] transition-all ${
                active ? "border-ice/50 bg-ice/10 text-ice" : "border-line bg-surface-soft text-ink-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              <span className="tabular">{formatToman(preset * 10)}</span>
              <span className="ms-1 text-[10px] opacity-70">تومان</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        <label htmlFor="custom-amount" className="mb-1.5 block text-[12px] text-ink-muted">
          مبلغ دلخواه (تومان)
        </label>
        <input
          id="custom-amount"
          inputMode="numeric"
          value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/[^\d]/g, ""))}
          placeholder="مثلاً ۲۵۰۰۰۰"
          className="h-12 w-full rounded-[14px] border border-line bg-surface-soft px-4 text-sm text-ink placeholder:text-ink-faint focus:border-ice/50 focus:outline-none"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setGateway("rial")}
          className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-3 text-right transition-all ${
            gateway === "rial" ? "border-ice/50 bg-ice/[0.08]" : "border-line bg-surface-soft hover:border-line-strong"
          }`}
        >
          <CreditCard className={`size-4 ${gateway === "rial" ? "text-ice" : "text-ink-muted"}`} aria-hidden />
          <span>
            <span className="block text-[13px] font-medium text-ink">درگاه ریالی</span>
            <span className="block text-[11px] text-ink-faint">زرین‌پال</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setGateway("crypto")}
          className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-3 text-right transition-all ${
            gateway === "crypto" ? "border-ice/50 bg-ice/[0.08]" : "border-line bg-surface-soft hover:border-line-strong"
          }`}
        >
          <Zap className={`size-4 ${gateway === "crypto" ? "text-ice" : "text-ink-muted"}`} aria-hidden />
          <span>
            <span className="block text-[13px] font-medium text-ink">کریپتو</span>
            <span className="block text-[11px] text-ink-faint">USDT / TON</span>
          </span>
        </button>
      </div>

      <Button onClick={submit} loading={loading} size="lg" className="mt-5 w-full">
        پرداخت {faDigits(formatToman(amount * 10))} تومان
      </Button>
    </div>
  );
}
