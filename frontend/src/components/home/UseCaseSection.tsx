import Link from "next/link";
import { ArrowLeft, Code2, FileSearch, PenTool, Sparkles } from "lucide-react";

import { Reveal } from "@/components/ui/Reveal";

const useCases = [
  {
    icon: Code2,
    title: "برنامه‌نویسی و توسعه",
    desc: "کدنویسی سریع‌تر با Agent، ریفکتور کل پروژه و دیباگ هوشمند.",
    pick: "Cursor Pro + Claude Pro",
    href: "/products/cursor-pro",
    accent: "#7C3AED",
  },
  {
    icon: PenTool,
    title: "تولید محتوا و نویسندگی",
    desc: "متن طبیعی و روان، تحلیل اسناد بلند، ترجمه تخصصی و سناریونویسی.",
    pick: "Claude Pro",
    href: "/products/claude-pro",
    accent: "#D97757",
  },
  {
    icon: FileSearch,
    title: "پژوهش و مقاله",
    desc: "جستجوی دقیق در وب، خلاصه‌سازی منابع علمی و پاسخ‌های لینک‌دار.",
    pick: "Perplexity Pro",
    href: "/products/perplexity-pro",
    accent: "#22B8CF",
  },
  {
    icon: Sparkles,
    title: "همه‌کاره روزمره",
    desc: "ساخت تصویر، مکالمه صوتی، تحلیل اکسل و انجام تمام کارهای روزانه.",
    pick: "ChatGPT Plus",
    href: "/products/chatgpt-plus",
    accent: "#10A37F",
  },
];

export function UseCaseSection() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ice">انتخاب هوشمند</p>
          <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">
            برای چه کاری دنبال هوش مصنوعی هستی؟
          </h2>
        </div>
        <Link
          href="/finder"
          className="glass press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink"
        >
          تست ۲۰ ثانیه‌ای
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {useCases.map((item, idx) => (
          <Reveal key={item.title} delay={idx * 60}>
            <Link
              href={item.href}
              className="surface glass-hover group flex h-full flex-col rounded-[28px] p-6"
            >
              <span
                className="grid size-12 place-items-center rounded-[16px]"
                style={{
                  background: `color-mix(in srgb, ${item.accent} 16%, transparent)`,
                  color: item.accent,
                }}
              >
                <item.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-extrabold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-7 text-ink-muted">{item.desc}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                <span className="ltr-isolate text-xs font-bold" style={{ color: item.accent }}>
                  {item.pick}
                </span>
                <ArrowLeft
                  className="size-4 text-ink-faint transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-ink"
                  aria-hidden
                />
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
