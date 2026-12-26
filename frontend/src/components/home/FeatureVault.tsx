import Image from "next/image";
import { BellRing, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";

import { OtpDemo } from "@/components/home/OtpDemo";
import { Reveal } from "@/components/ui/Reveal";

const features = [
  {
    icon: LockKeyhole,
    title: "اطلاعات اکانت فقط برای تو",
    text: "ایمیل و رمز فقط در داشبورد سفارش تو نمایش داده می‌شود و در اختیار کسی دیگر قرار نمی‌گیرد.",
  },
  {
    icon: ShieldCheck,
    title: "هر اکانت فقط یک بار فروخته می‌شود",
    text: "هنگام پرداخت، اکانت برای سفارش تو رزرو می‌شود تا هیچ‌وقت به دو نفر تحویل داده نشود.",
  },
  {
    icon: BellRing,
    title: "یادآوری تمدید",
    text: "سه روز قبل از پایان اشتراک، در داشبورد و تلگرام یادآوری می‌کنیم تا دسترسی‌ات قطع نشود.",
  },
];

export function FeatureVault() {
  return (
    <section id="vault" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 py-14 sm:px-8 sm:py-20">
      <div className="relative overflow-hidden rounded-[36px] bg-[#0a0a0f] px-6 py-12 text-white sm:px-10 sm:py-16 lg:px-14">
        <div
          className="pointer-events-none absolute -start-24 -top-24 size-96 rounded-full opacity-50 blur-3xl"
          style={{ background: "rgba(0,113,227,0.55)" }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-32 -end-16 size-96 rounded-full opacity-40 blur-3xl"
          style={{ background: "rgba(88,86,214,0.6)" }}
          aria-hidden
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80">
              <KeyRound className="size-3.5" aria-hidden />
              کد ورود خودکار
            </p>
            <h2 className="mt-5 max-w-[20ch] text-[length:var(--text-section)] font-extrabold leading-[1.3] text-white">
              کد ورود را خودت بگیر، حتی ساعت ۳ بامداد.
            </h2>
            <p className="mt-5 max-w-[52ch] text-[length:var(--text-lead)] leading-[1.9] text-white/70">
              کافی است در داشبورد سفارش روی «دریافت کد ورود» بزنی؛ سیستم کد شش‌رقمی را می‌سازد یا آخرین کد ایمیل اکانت
              را استخراج می‌کند.
            </p>

            <ul className="mt-8 space-y-5">
              {features.map((feature) => (
                <li key={feature.title} className="flex items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-white/10 text-white">
                    <feature.icon className="size-[18px]" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-white">{feature.title}</h3>
                    <p className="mt-1 max-w-[48ch] text-sm leading-7 text-white/65">{feature.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <Reveal delay={120} className="relative">
            <div className="float-slow">
              <OtpDemo />
            </div>
            <div className="glass-strong rim float-slower mx-auto mt-5 w-[86%] rounded-[24px] p-1.5">
              <Image
                src="/product/otp.png"
                alt="نمونه واقعی کارت کد ورود در داشبورد سفارش هوش کارت"
                width={720}
                height={360}
                className="h-auto w-full rounded-[18px]"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
