import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function CtaBand() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
      <Reveal>
        <div className="glass-strong relative overflow-hidden rounded-[32px] px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="absolute -top-32 left-1/2 size-[420px] -translate-x-1/2 rounded-full bg-ice/20 blur-3xl" aria-hidden />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-ice/50 to-transparent" aria-hidden />
          <div className="relative">
            <h2 className="text-balance mx-auto max-w-2xl text-3xl font-bold leading-[1.4] tracking-tight sm:text-4xl">
              همین حالا اولین اکانت هوش مصنوعی‌ات را <span className="text-gradient">تحویل بگیر.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-ink-muted">
              پرداخت کن، اکانت را همان لحظه بگیر و کد ورود را با یک کلیک ببین. گارانتی تعویض هم همراهت است.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button href="/products" size="lg">
                مشاهده محصولات
                <ArrowLeft className="size-4" aria-hidden />
              </Button>
              <Button href="/dashboard/support" variant="secondary" size="lg">
                سوالی دارم
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
