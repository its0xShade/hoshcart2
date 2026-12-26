"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    q: "اکانت‌ها شخصی هستند یا اشتراکی؟",
    a: "هر اکانت برای استفاده شخصی شما تحویل داده می‌شود و اطلاعات ورود آن فقط در داشبورد شما نمایش داده می‌شود. اشتراک‌گذاری با دیگران یا تغییر ایمیل و رمز، گارانتی را باطل می‌کند.",
  },
  {
    q: "تحویل اکانت چقدر طول می‌کشد؟",
    a: "پس از تأیید پرداخت، اکانت بلافاصله در داشبورد و ربات تلگرام تحویل داده می‌شود.",
  },
  {
    q: "اگر اکانت از کار بیفتد چه می‌شود؟",
    a: "در طول دوره گارانتی، از صفحه سفارش یا بخش پشتیبانی درخواست تعویض ثبت می‌کنید و اکانت جایگزین به همان سفارش متصل می‌شود.",
  },
  {
    q: "کد ورود را چطور دریافت کنم؟",
    a: "وارد داشبورد شوید، به بخش سفارش‌های من بروید و دکمه «دریافت کد ورود» را بزنید. کد شش‌رقمی همراه با شمارش معکوس نمایش داده می‌شود و هر ۳۰ ثانیه تازه می‌شود.",
  },
  {
    q: "چه روش‌های پرداختی پشتیبانی می‌شود؟",
    a: "درگاه ریالی زرین‌پال، پرداخت کریپتو با USDT (شبکه TRC20) یا TON، و کیف پول داخلی هوش کارت.",
  },
  {
    q: "چطور اکانت را تمدید کنم؟",
    a: "سه روز قبل از پایان اشتراک، یادآوری تمدید در ربات تلگرام و داشبورد نمایش داده می‌شود. با یک کلیک تمدید کنید و مهلت گارانتی همان اکانت به همان میزان افزایش می‌یابد.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="mx-auto max-w-[1240px] scroll-mt-28 px-5 py-14 sm:px-8 sm:py-20">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <div>
          <p className="text-sm font-semibold text-ice">راهنما</p>
          <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">سوالات پرتکرار</h2>
          <p className="mt-4 max-w-[36ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
            هر چیزی که قبل از خرید باید بدانی.
          </p>
        </div>

        <div className="glass overflow-hidden rounded-[28px] px-5 sm:px-7">
          {faqs.map((item, index) => {
            const isOpen = open === index;
            return (
              <div key={item.q} className={index > 0 ? "border-t border-[var(--separator)]" : ""}>
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-right"
                  >
                    <span className="text-[15px] font-bold text-ink sm:text-base">{item.q}</span>
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                        isOpen ? "rotate-45 bg-ice text-white" : "bg-[var(--surface-2)] text-ink-muted"
                      }`}
                      aria-hidden
                    >
                      <Plus className="size-4" />
                    </span>
                  </button>
                </h3>
                {isOpen ? (
                  <div id={`faq-panel-${index}`} className="fade-in pb-5 pe-10">
                    <p className="max-w-[62ch] text-[15px] leading-8 text-ink-muted">{item.a}</p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
