import { ArrowLeft, Headset, ShieldCheck, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function CtaBand() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20">
      <Reveal>
        <div className="glass-strong rim relative overflow-hidden rounded-[36px] px-6 py-12 text-center sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute -start-20 -top-24 size-80 rounded-full opacity-60 blur-3xl"
            style={{ background: "var(--orb-1)" }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-28 -end-16 size-80 rounded-full opacity-50 blur-3xl"
            style={{ background: "var(--orb-2)" }}
            aria-hidden
          />

          <div className="relative mx-auto max-w-2xl">
            <span className="glass mx-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
              <Sparkles className="size-3.5 text-ice" aria-hidden />
              آماده شروع هستی؟
            </span>
            <h2 className="mt-5 text-[length:var(--text-section)] font-extrabold leading-tight text-ink">
              اکانتت را انتخاب کن.
            </h2>
            <p className="mx-auto mt-4 max-w-[48ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
              پرداخت کن، اکانت را همان لحظه بگیر و کد ورود را با یک کلیک ببین.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button href="/products" size="lg" className="w-full sm:w-auto">
                انتخاب اکانت
                <ArrowLeft className="size-4" aria-hidden />
              </Button>
              <Button href="/dashboard/support" variant="secondary" size="lg" className="w-full sm:w-auto">
                <Headset className="size-4" aria-hidden />
                گفتگو با پشتیبانی
              </Button>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-xs text-ink-faint">
              <ShieldCheck className="size-4 text-mint" aria-hidden />
              پرداخت امن، تحویل آنی و گارانتی تعویض در طول اشتراک
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
