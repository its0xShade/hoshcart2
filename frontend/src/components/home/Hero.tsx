import { ArrowLeft, Headphones, ShieldCheck, Sparkles, Zap } from "lucide-react";

import { HeroShowcase } from "@/components/home/HeroShowcase";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import type { Product, Rate } from "@/lib/types";

export function Hero({ products, rate = null }: { products: Product[]; rate?: Rate | null }) {
  return (
    <section className="relative overflow-hidden pb-14 pt-28 sm:pt-36 lg:pb-20 lg:pt-40">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
          <div>
            <Reveal>
              <p className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold text-ink-muted">
                <span className="size-2 rounded-full bg-mint shadow-[0_0_0_4px_color-mix(in_srgb,var(--green)_20%,transparent)]" aria-hidden />
                تحویل کاملاً خودکار در کمتر از ۳۰ ثانیه
              </p>
            </Reveal>

            <Reveal delay={70}>
              <h1 className="mt-6 text-[length:var(--text-display)] font-extrabold leading-[1.15] text-ink">
                اکانت اصلی <span className="text-gradient">هوش مصنوعی</span>
                <br />
                بدون دردسر کارت ارزی.
              </h1>
            </Reveal>

            <Reveal delay={140}>
              <p className="mt-5 max-w-[50ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
                ChatGPT Plus، Claude Pro، Cursor Pro و Perplexity Pro با پرداخت ریالی یا کریپتو، کد ورود خودکار
                (OTP) و گارانتی تعویض واقعی.
              </p>
            </Reveal>

            <Reveal delay={210}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button href="/products" size="lg" className="w-full sm:w-auto">
                  مشاهده و خرید اکانت
                  <ArrowLeft className="size-4" aria-hidden />
                </Button>
                <Button href="/finder" variant="secondary" size="lg" className="w-full sm:w-auto">
                  <Sparkles className="size-4 text-ice" aria-hidden />
                  کدام ابزار برای من بهتر است؟
                </Button>
              </div>
            </Reveal>

            <Reveal delay={280}>
              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3 border-t border-[var(--separator)] pt-6">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-ink-faint">
                    <Zap className="size-3.5 text-ice" aria-hidden />
                    سرعت تحویل
                  </dt>
                  <dd className="mt-1 text-lg font-extrabold text-ink">آنی و ۲۴/۷</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-ink-faint">
                    <ShieldCheck className="size-3.5 text-mint" aria-hidden />
                    ضمانت خرید
                  </dt>
                  <dd className="mt-1 text-lg font-extrabold text-ink">تعویض کامل</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-ink-faint">
                    <Headphones className="size-3.5 text-ice" aria-hidden />
                    پشتیبانی
                  </dt>
                  <dd className="mt-1 text-lg font-extrabold text-ink">هوشمند + انسانی</dd>
                </div>
              </dl>
            </Reveal>
          </div>

          <Reveal delay={160}>
            <HeroShowcase products={products} rate={rate} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
