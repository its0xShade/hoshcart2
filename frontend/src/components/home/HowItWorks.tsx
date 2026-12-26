import { CreditCard, KeyRound, MousePointerClick } from "lucide-react";

import { Reveal } from "@/components/ui/Reveal";

const steps = [
  {
    number: "۰۱",
    icon: MousePointerClick,
    title: "پلن را انتخاب کن",
    text: "محصول و مدت اشتراک را انتخاب کن؛ موجودی و قیمت لحظه‌ای است. پرداخت ریالی، کریپتو یا کیف پول.",
  },
  {
    number: "۰۲",
    icon: CreditCard,
    title: "پرداخت امن",
    text: "پرداخت در درگاه زرین‌پال یا شبکه TON/USDT انجام می‌شود و بلافاصله در سمت سرور تأیید می‌گردد.",
  },
  {
    number: "۰۳",
    icon: KeyRound,
    title: "تحویل آنی و کد ورود",
    text: "اکانت همان لحظه در داشبورد و ربات تلگرام تحویل داده می‌شود؛ کد ورود را با یک کلیک دریافت کن.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:py-24">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-[12px] font-medium text-ice">فرایند خرید</p>
        <h2 className="text-balance mt-2 text-3xl font-bold tracking-tight sm:text-4xl">سه قدم تا اولین اکانت</h2>
        <p className="mt-3 text-sm leading-7 text-ink-muted">
          بدون تماس با پشتیبانی، بدون انتظار برای تأیید دستی. همه‌چیز خودکار و در چند ثانیه.
        </p>
      </Reveal>

      <div className="relative mt-12 grid gap-4 md:grid-cols-3">
        <div className="pointer-events-none absolute inset-x-[16%] top-12 hidden border-t border-dashed border-line md:block" aria-hidden />
        {steps.map((step, index) => (
          <Reveal key={step.number} delay={index * 0.08}>
            <div className="glass glass-hover relative h-full rounded-[24px] p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-2xl border border-ice/25 bg-ice/10 text-ice">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="tabular text-2xl font-bold text-ink/10">{step.number}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-[13px] leading-7 text-ink-muted">{step.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
