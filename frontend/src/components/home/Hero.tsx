import { ArrowLeft, KeyRound, ShieldCheck, Sparkles, Zap } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { VaultDemo } from "@/components/home/VaultDemo";

const stats = [
  { value: "۶۰ ثانیه", label: "میانگین زمان تحویل" },
  { value: "۲۴/۷", label: "پشتیبانی هوشمند" },
  { value: "۳۰ روز", label: "گارانتی تعویض" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        <div className="text-center lg:text-right">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-soft px-3.5 py-1.5 text-[12px] text-ink-muted backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-ice opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-ice" />
            </span>
            فروشگاه تمام‌خودکار اکانت‌های هوش مصنوعی
          </div>

          <h1 className="text-balance mt-6 text-[clamp(2rem,4.4vw,3.4rem)] font-bold leading-[1.4] tracking-tight">
            اکانت هوش مصنوعی را
            <br />
            <span className="text-gradient">در چند ثانیه</span> تحویل بگیر.
          </h1>

          <p className="text-pretty mx-auto mt-6 max-w-xl text-[15px] leading-8 text-ink-muted sm:text-base lg:mx-0">
            ChatGPT Plus، Claude Pro، Cursor Pro و بیشتر — پرداخت کن، اکانت را همان لحظه تحویل بگیر و کد ورود را با یک
            کلیک ببین. حتی نیمه‌شب، بدون انتظار برای ادمین.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Button href="/products" size="lg" className="w-full sm:w-auto">
              خرید اکانت
              <ArrowLeft className="size-4" aria-hidden />
            </Button>
            <Button href="/#how" variant="secondary" size="lg" className="w-full sm:w-auto">
              <Sparkles className="size-4 text-ice" aria-hidden />
              چطور کار می‌کند؟
            </Button>
          </div>

          <dl className="mt-10 grid grid-cols-3 gap-3 sm:gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-line bg-surface-soft px-3 py-3.5 text-center lg:text-right">
                <dt className="text-[11px] text-ink-faint">{stat.label}</dt>
                <dd className="tabular mt-1 text-lg font-semibold text-ink sm:text-xl">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-ink-faint lg:justify-start">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="size-3.5 text-ice" aria-hidden /> تحویل آنی پس از پرداخت
            </span>
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="size-3.5 text-ice" aria-hidden /> دریافت خودکار کد ورود
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-mint" aria-hidden /> گارانتی تعویض
            </span>
          </div>
        </div>

        <div className="relative">
          <VaultDemo />
        </div>
      </div>
    </section>
  );
}
