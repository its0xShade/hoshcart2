import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Sparkles } from "lucide-react";

import { PromptsLibrary, type PromptItem } from "@/components/prompts/PromptsLibrary";
import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "کتابخانه پرامپت‌های آماده فارسی",
  description: "مجموعه رایگان پرامپت‌های حرفه‌ای فارسی برای ChatGPT Plus، Claude Pro، Cursor Pro و Perplexity Pro با کپی یک‌کلیکی.",
  alternates: { canonical: "/prompts" },
};

const PROMPTS: PromptItem[] = [
  {
    id: "cursor-refactor",
    title: "ریفکتور حرفه‌ای یک ماژول بدون تغییر رفتار",
    tool: "Cursor",
    brand: "Anysphere",
    accent: "#7C3AED",
    slug: "cursor-pro",
    category: "برنامه‌نویسی",
    prompt:
      "این فایل را بدون تغییر در خروجی و API عمومی بررسی کن. نقاط تکراری، توابع بیش‌ازحد طولانی و باگ‌های احتمالی را لیست کن؛ سپس تمیزترین ریفکتور ممکن را همراه با توضیح کوتاه هر تغییر پیشنهاد بده.",
  },
  {
    id: "claude-copy",
    title: "نوشتن صفحه فرود (Landing Copy) پرفروش",
    tool: "Claude",
    brand: "Anthropic",
    accent: "#D97757",
    slug: "claude-pro",
    category: "سئو و بازاریابی",
    prompt:
      "به‌عنوان یک کپی‌رایتر ارشد فارسی، برای محصول [نام محصول] یک لندینگ‌پیج متقاعدکننده بنویس شامل: تیتر اصلی (حداکثر ۸ کلمه)، زیرتیتر شفاف، ۳ مزیت کلیدی برای مشتری، پاسخ به ۲ دغدغه اصلی خریدار و یک CTA قدرتمند. لحن حرفه‌ای، صمیمی و بدون کلیشه باشد.",
  },
  {
    id: "chatgpt-plan",
    title: "ساخت نقشه راه یادگیری ۳۰ روزه",
    tool: "ChatGPT",
    brand: "OpenAI",
    accent: "#10A37F",
    slug: "chatgpt-plus",
    category: "بهره‌وری",
    prompt:
      "من می‌خواهم در ۳۰ روز آینده با روزی [تعداد] ساعت زمان، مهارت [نام مهارت] را در سطح کاربردی یاد بگیرم. یک برنامه هفتگی دقیق با تمرین‌های عملی، پروژه نهایی و منابع معتبر طراحی کن.",
  },
  {
    id: "perplexity-research",
    title: "تحقیق عمیق بازار و مقایسه رقبا با منبع",
    tool: "Perplexity",
    brand: "Perplexity",
    accent: "#22B8CF",
    slug: "perplexity-pro",
    category: "پژوهش",
    prompt:
      "جدیدترین وضعیت بازار [موضوع/حوزه] را بررسی کن. ۵ رقیب اصلی، مدل قیمت‌گذاری، نقاط قوت/ضعف و فرصت‌های خالی بازار را همراه با لینک مستقیم منابع معتبر و تاریخ هر منبع در یک جدول خلاصه کن.",
  },
  {
    id: "claude-review",
    title: "بازبینی و ویراستاری حرفه‌ای متن فارسی",
    tool: "Claude",
    brand: "Anthropic",
    accent: "#D97757",
    slug: "claude-pro",
    category: "نویسندگی",
    prompt:
      "این متن فارسی را از نظر نیم‌فاصله، روانی جملات، وضوح پیام و پرهیز از ترجمه‌زدگی ویراستاری کن. اول نسخه نهایی و تمیز را بده، سپس در ۳ خط توضیح بده چه اصلاحات کلیدی انجام دادی:\n\n[متن خود را اینجا قرار دهید]",
  },
  {
    id: "cursor-tests",
    title: "نوشتن تست‌های دقیق برای حالت‌های مرزی",
    tool: "Cursor",
    brand: "Anysphere",
    accent: "#7C3AED",
    slug: "cursor-pro",
    category: "برنامه‌نویسی",
    prompt:
      "برای تابع/سرویس انتخاب‌شده تست‌های واحد (Unit Tests) بنویس که علاوه بر مسیر اصلی (Happy Path)، تمام Edge Caseها، ورودی‌های خالی/نامعتبر و خطاهای شبکه یا تایم‌اوت را پوشش دهد.",
  },
  {
    id: "chatgpt-email",
    title: "نوشتن ایمیل حرفه‌ای فارسی یا انگلیسی",
    tool: "ChatGPT",
    brand: "OpenAI",
    accent: "#10A37F",
    slug: "chatgpt-plus",
    category: "نویسندگی",
    prompt:
      "یک ایمیل کوتاه، محترمانه و حرفه‌ای با موضوع [موضوع] برای [مخاطب] بنویس. هدف اصلی این است که مخاطب [اقدام مورد انتظار] را انجام دهد. ۲ پیشنهاد برای Subject Line هم اضافه کن.",
  },
  {
    id: "perplexity-summary",
    title: "خلاصه‌سازی مستند مقالات علمی و اخبار",
    tool: "Perplexity",
    brand: "Perplexity",
    accent: "#22B8CF",
    slug: "perplexity-pro",
    category: "پژوهش",
    prompt:
      "جدیدترین تحقیقات و اخبار معتبر در مورد [موضوع] در ۶ ماه گذشته را پیدا کن. یافته‌های کلیدی را در ۵ بولت‌پوینت ساده فارسی همراه با منبع اصلی و کاربرد عملی هرکدام بنویس.",
  },
];

export default function PromptsPage() {
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "پرامپت‌های آماده", path: "/prompts" },
  ]);

  return (
    <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">پرامپت‌های آماده</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <p className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ice">
          <Sparkles className="size-3.5" aria-hidden />
          منبع رایگان هوش کارت
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          کتابخانه پرامپت‌های آماده فارسی
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          پرامپت‌های تست‌شده و کاربردی برای گرفتن بهترین خروجی از ChatGPT، Claude، Cursor و Perplexity — فقط با یک
          کلیک کپی کن.
        </p>
      </header>

      <div className="mt-10">
        <PromptsLibrary items={PROMPTS} />
      </div>
    </div>
  );
}
