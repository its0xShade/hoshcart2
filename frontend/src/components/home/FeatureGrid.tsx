import { CreditCard, Headset, KeyRound, RefreshCw, ShieldCheck, Zap } from "lucide-react";

import { Reveal } from "@/components/ui/Reveal";

const cards = [
  {
    icon: CreditCard,
    title: "پرداخت آسان",
    text: "ریالی از درگاه زرین‌پال، USDT و TON، یا کیف پول هوش کارت؛ هر کدام راحت‌تری.",
  },
  {
    icon: ShieldCheck,
    title: "گارانتی تعویض",
    text: "اگر اکانت در طول اشتراک از کار بیفتد، بدون هزینه جایگزین می‌شود.",
  },
  {
    icon: Headset,
    title: "پشتیبانی ۲۴ ساعته",
    text: "هوشیار، دستیار هوشمند هوش کارت، همیشه آنلاین است و تیکت انسانی هم داری.",
  },
  {
    icon: KeyRound,
    title: "کد ورود با یک کلیک",
    text: "کد شش‌رقمی TOTP یا کد ایمیل، همراه با شمارش معکوس در داشبورد.",
  },
];

export function FeatureGrid() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold text-ice">چرا هوش کارت</p>
        <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">ساخته‌شده برای خرید بی‌دردسر</h2>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          همه‌چیز از پرداخت تا تحویل و تمدید، در یک داشبورد ساده.
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Reveal className="md:col-span-2">
          <div className="relative h-full overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#0071e3_0%,#2f6bff_45%,#5856d6_100%)] p-7 text-white shadow-[0_24px_60px_-24px_rgba(0,113,227,0.7)] sm:p-9">
            <div
              className="pointer-events-none absolute -end-10 -top-16 size-64 rounded-full bg-white/20 blur-3xl"
              aria-hidden
            />
            <div className="relative flex h-full flex-col">
              <span className="grid size-12 place-items-center rounded-[16px] bg-white/15 text-white backdrop-blur">
                <Zap className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 text-[length:var(--text-section)] font-extrabold leading-tight text-white">
                تحویل آنی، بدون انتظار.
              </h3>
              <p className="mt-3 max-w-[42ch] text-[15px] leading-8 text-white/80">
                پرداخت که تأیید شود، اکانت همان لحظه در داشبورد و ربات تلگرام است. کد ورود را هم خودت با یک کلیک
                می‌گیری.
              </p>
              <div className="mt-7 flex flex-wrap gap-2">
                {["تحویل در چند ثانیه", "کد ورود خودکار", "تمدید یک‌کلیکی"].map((item) => (
                  <span key={item} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Reveal>

        {cards.map((card, index) => (
          <Reveal key={card.title} delay={80 + index * 70}>
            <div className="surface glass-hover h-full rounded-[28px] p-7">
              <span className="grid size-12 place-items-center rounded-[16px] bg-ice/10 text-ice">
                <card.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-[length:var(--text-title)] font-bold text-ink">{card.title}</h3>
              <p className="mt-2 text-[15px] leading-8 text-ink-muted">{card.text}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={120} className="mt-4">
        <div className="glass flex flex-col items-start justify-between gap-4 rounded-[28px] p-6 sm:flex-row sm:items-center sm:p-7">
          <div className="flex items-center gap-3.5">
            <span className="grid size-12 shrink-0 place-items-center rounded-[16px] bg-mint/12 text-mint">
              <RefreshCw className="size-5" aria-hidden />
            </span>
            <div>
              <h3 className="text-base font-bold text-ink">تمدید یک‌کلیکی</h3>
              <p className="mt-1 text-sm leading-7 text-ink-muted">
                سه روز قبل از انقضا یادآوری می‌کنیم؛ با یک کلیک تمدید کن و گارانتی همان اکانت ادامه پیدا می‌کند.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
