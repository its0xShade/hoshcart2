import { CreditCard, MousePointerClick, Rocket } from "lucide-react";

import { Reveal } from "@/components/ui/Reveal";

const steps = [
  {
    number: "۰۱",
    title: "پلن را انتخاب کن",
    text: "محصول و مدت اشتراک را انتخاب کن؛ موجودی و قیمت لحظه‌ای است.",
    icon: MousePointerClick,
  },
  {
    number: "۰۲",
    title: "پرداخت امن",
    text: "درگاه ریالی زرین‌پال، USDT یا TON، یا کیف پول هوش کارت.",
    icon: CreditCard,
  },
  {
    number: "۰۳",
    title: "تحویل آنی",
    text: "اکانت همان لحظه در داشبورد و ربات تلگرام؛ کد ورود با یک کلیک.",
    icon: Rocket,
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold text-ice">خرید در سه قدم</p>
        <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">از انتخاب تا تحویل، چند ثانیه</h2>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          بدون تماس با پشتیبانی و بدون انتظار برای تأیید دستی.
        </p>
      </div>

      <ol className="relative mt-10 grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <Reveal key={step.number} as="li" delay={index * 90}>
            <div className="surface glass-hover relative h-full overflow-hidden rounded-[28px] p-7">
              <span className="pointer-events-none absolute -end-2 -top-4 font-display text-[88px] font-extrabold leading-none text-ink/[0.05]" aria-hidden>
                {step.number}
              </span>
              <span className="grid size-12 place-items-center rounded-[16px] bg-[linear-gradient(145deg,#3aa0ff,#0071e3_55%,#5856d6)] text-white shadow-[0_10px_24px_-10px_rgba(0,113,227,0.8),inset_0_1px_0_rgba(255,255,255,0.4)]">
                <step.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-[length:var(--text-title)] font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-8 text-ink-muted">{step.text}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
