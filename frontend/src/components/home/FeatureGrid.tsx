import { Bot, CreditCard, LockKeyhole, ShieldCheck } from "lucide-react";

import { Reveal } from "@/components/ui/Reveal";

const items = [
  {
    icon: LockKeyhole,
    title: "امنیت در سطح بانکی",
    text: "رمزنگاری AES-256-GCM، قفل هم‌زمانی با تراکنش دیتابیس و Redis، و تأیید پرداخت فقط در سمت سرور.",
    className: "md:col-span-2",
  },
  {
    icon: CreditCard,
    title: "پرداخت دوگانه",
    text: "درگاه ریالی زرین‌پال برای راحتی، و USDT/TON برای پرداخت بدون قطعی.",
    className: "",
  },
  {
    icon: Bot,
    title: "ایجنت پشتیبانی ۲۴/۷",
    text: "پاسخ فوری به سوالات رایج، بررسی سفارش و ثبت تعویض با گاردریل امنیتی.",
    className: "",
  },
  {
    icon: ShieldCheck,
    title: "گارانتی تعویض",
    text: "اگر اکانت در طول دوره اشتراک از کار بیفتد، بدون هزینه جایگزین می‌شود.",
    className: "md:col-span-2",
  },
];

export function FeatureGrid() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((item, index) => (
          <Reveal key={item.title} delay={index * 0.06} className={item.className}>
            <div className="glass glass-hover h-full rounded-[24px] p-6">
              <span className="grid size-11 place-items-center rounded-2xl border border-line bg-surface-soft text-ice">
                <item.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 max-w-md text-[13px] leading-7 text-ink-muted">{item.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
