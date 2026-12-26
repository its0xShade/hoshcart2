"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    q: "اکانت‌ها شخصی هستند یا اشتراکی؟",
    a: "هر اکانت برای استفاده شخصی شما تحویل داده می‌شود و اطلاعات ورود آن فقط در داشبورد شما نمایش داده می‌شود. اشتراک‌گذاری با دیگران یا تغییر ایمیل و رمز، گارانتی را باطل می‌کند.",
  },
  {
    q: "تحویل اکانت چقدر طول می‌کشد؟",
    a: "پس از تأیید پرداخت، اکانت بلافاصله در داشبورد و ربات تلگرام تحویل داده می‌شود. میانگین زمان تحویل کمتر از ۶۰ ثانیه است.",
  },
  {
    q: "اگر اکانت از کار بیفتد چه می‌شود؟",
    a: "در طول دوره گارانتی (مثلاً ۳۰ روز)، از صفحه سفارش یا چت پشتیبانی درخواست تعویض ثبت می‌کنید و اکانت جایگزین به همان سفارش متصل می‌شود.",
  },
  {
    q: "کد ورود (OTP) را چطور دریافت کنم؟",
    a: "وارد داشبورد → سفارش‌های من → سفارش موردنظر شوید و دکمه «دریافت کد ورود» را بزنید. کد ۶ رقمی همراه با شمارش معکوس نمایش داده می‌شود و هر ۳۰ ثانیه تازه می‌شود.",
  },
  {
    q: "چه روش‌های پرداختی پشتیبانی می‌شود؟",
    a: "درگاه ریالی زرین‌پال، پرداخت کریپتو با USDT (شبکه TRC20) یا TON، و کیف پول داخلی هوش کارت. می‌توانید کیف پول را شارژ کنید و خرید را سریع‌تر تمام کنید.",
  },
  {
    q: "چطور اکانت را تمدید کنم؟",
    a: "سه روز قبل از پایان اشتراک، یادآوری تمدید در ربات تلگرام و داشبورد نمایش داده می‌شود. با یک کلیک تمدید کنید؛ مهلت گارانتی همان اکانت به همان میزان افزایش می‌یابد.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-5 py-20 sm:py-24">
      <div className="text-center">
        <p className="text-[12px] font-medium text-ice">سوالات پرتکرار</p>
        <h2 className="text-balance mt-2 text-3xl font-bold tracking-tight sm:text-4xl">هر چیزی که قبل از خرید باید بدانی</h2>
      </div>

      <div className="mt-10 space-y-3">
        {faqs.map((item, index) => {
          const isOpen = open === index;
          return (
            <div key={item.q} className="glass overflow-hidden rounded-[20px]">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-right"
              >
                <span className="text-sm font-medium text-ink">{item.q}</span>
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full border border-line bg-surface-soft text-ink-muted transition-transform duration-300 ${isOpen ? "rotate-45 border-ice/40 text-ice" : ""}`}
                >
                  <Plus className="size-4" aria-hidden />
                </span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <p className="px-5 pb-5 text-[13px] leading-7 text-ink-muted">{item.a}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
