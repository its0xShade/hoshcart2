import { BellRing, KeyRound, Lock, RefreshCw } from "lucide-react";

import { Reveal } from "@/components/ui/Reveal";

const features = [
  { icon: Lock, title: "انبار رمزنگاری‌شده", text: "اطلاعات اکانت‌ها با AES-256-GCM رمزنگاری می‌شود و کلید فقط در متغیر محیطی سرور است." },
  { icon: RefreshCw, title: "رزرو بدون تداخل", text: "هر اکانت هنگام پرداخت قفل می‌شود تا هرگز یک اکانت به دو نفر فروخته نشود." },
  { icon: BellRing, title: "یادآوری تمدید", text: "سه روز قبل از پایان اشتراک، یادآوری تمدید با یک کلیک ارسال می‌شود." },
];

export function FeatureVault() {
  return (
    <section id="vault" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <p className="text-[12px] font-medium text-ice">سرویس کد ورود</p>
          <h2 className="text-balance mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            کد ورود را خودت بگیر؛ <span className="text-gradient">حتی ساعت ۳ بامداد.</span>
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-8 text-ink-muted">
            بزرگ‌ترین دردسر اکانت‌های هوش مصنوعی، درخواست کد تأیید در ساعات نیمه‌شب است. در هوش کارت کافی است روی
            «دریافت کد ورود» بزنید؛ سیستم کد ۶ رقمی TOTP را تولید می‌کند یا آخرین کد ایمیل اکانت را استخراج می‌کند.
          </p>

          <ul className="mt-8 space-y-4">
            {features.map((feature) => (
              <li key={feature.title} className="flex gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface-soft text-ice">
                  <feature.icon className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{feature.title}</p>
                  <p className="mt-1 text-[13px] leading-6 text-ink-muted">{feature.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="glass-strong relative overflow-hidden rounded-[28px] p-6 sm:p-8">
            <div className="absolute -top-24 -left-24 size-64 rounded-full bg-ice/15 blur-3xl" aria-hidden />
            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[12px] text-ink-muted">
                  <KeyRound className="size-4 text-ice" aria-hidden />
                  گاوصندوق کد ورود
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/25 bg-mint/10 px-2.5 py-1 text-[11px] text-mint">
                  <span className="size-1.5 rounded-full bg-mint" aria-hidden />
                  فعال
                </span>
              </div>

              <div className="mt-8 rounded-2xl border border-line bg-surface-2 p-6 text-center">
                <p className="text-[11px] text-ink-faint">کد فعلی · ChatGPT Plus</p>
                <p className="tabular mt-3 font-mono text-[44px] font-semibold leading-none tracking-[0.22em] text-ink sm:text-[52px]">
                  ۴۹۲ ۸۱۷
                </p>
                <div className="mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-line">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-l from-ice to-ice-strong" />
                </div>
                <p className="mt-3 text-[11px] text-ink-muted">۱۹ ثانیه تا تازه‌سازی خودکار</p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-2xl border border-line bg-surface-soft px-3 py-3">
                  <p className="tabular text-lg font-semibold text-ink">۰.۸ ثانیه</p>
                  <p className="mt-0.5 text-[11px] text-ink-faint">میانگین زمان پاسخ</p>
                </div>
                <div className="rounded-2xl border border-line bg-surface-soft px-3 py-3">
                  <p className="tabular text-lg font-semibold text-ink">۱۰۰٪ خودکار</p>
                  <p className="mt-0.5 text-[11px] text-ink-faint">بدون حضور ادمین</p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
