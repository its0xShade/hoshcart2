"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Code2, FileSearch, PenTool, RotateCcw, Sparkles, Wallet } from "lucide-react";
import { useMemo, useState } from "react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { faDigits, formatToman } from "@/lib/format";
import type { Product } from "@/lib/types";

type AnswerMap = {
  goal?: "allround" | "writing" | "coding" | "research";
  priority?: "quality" | "speed" | "budget";
  style?: "chat" | "editor" | "sources";
};

const steps = [
  {
    key: "goal" as const,
    title: "مهم‌ترین استفاده شما از هوش مصنوعی چیست؟",
    subtitle: "با انتخاب هدف اصلی، دقیق‌ترین پیشنهاد را می‌گیرید.",
    options: [
      { id: "allround", label: "همه‌کاره (چت، تصویر، صدا، تحلیل فایل)", desc: "می‌خواهم یک دستیار کامل برای همه کارها داشته باشم", icon: Sparkles },
      { id: "writing", label: "نویسندگی، تحلیل عمیق و کپی‌رایتینگ", desc: "کیفیت متن فارسی/انگلیسی و درک اسناد طولانی برایم مهم است", icon: PenTool },
      { id: "coding", label: "برنامه‌نویسی و توسعه پروژه", desc: "می‌خواهم داخل ادیتور با Agent سریع‌تر کد بزنم", icon: Code2 },
      { id: "research", label: "تحقیق، جستجو و پاسخ‌های مستند", desc: "می‌خواهم جواب‌ها همراه با منبع معتبر وب باشد", icon: FileSearch },
    ],
  },
  {
    key: "priority" as const,
    title: "در انتخاب اشتراک کدام معیار اولویت دارد؟",
    subtitle: "اولویت شما در رتبه‌بندی نهایی لحاظ می‌شود.",
    options: [
      { id: "quality", label: "بالاترین کیفیت و هوش مدل", desc: "نتیجه حرفه‌ای‌تر برایم از قیمت مهم‌تر است", icon: Sparkles },
      { id: "speed", label: "سرعت عمل در کارهای روزمره", desc: "می‌خواهم کارها در کمترین زمان انجام شوند", icon: Code2 },
      { id: "budget", label: "اقتصادی‌ترین گزینه ممکن", desc: "دنبال کمترین هزینه با بیشترین ارزش هستم", icon: Wallet },
    ],
  },
  {
    key: "style" as const,
    title: "بیشتر در چه محیطی کار می‌کنید؟",
    subtitle: "قدم آخر برای نمایش نتیجه اختصاصی شما.",
    options: [
      { id: "chat", label: "چت تعاملی و آپلود فایل", desc: "مرورگر یا اپلیکیشن موبایل", icon: PenTool },
      { id: "editor", label: "محیط کدنویسی (IDE / Editor)", desc: "ویرایش مستقیم فایل‌های پروژه", icon: Code2 },
      { id: "sources", label: "جستجوی عمیق با لینک و منبع", desc: "مقاله‌نویسی، پژوهش دانشگاهی و تحلیل بازار", icon: FileSearch },
    ],
  },
];

function scoreProduct(product: Product, answers: AnswerMap): number {
  const key = `${product.slug} ${product.name} ${product.brand}`.toLowerCase();
  let score = 10;

  if (answers.goal === "allround" && (key.includes("chatgpt") || key.includes("openai"))) score += 45;
  if (answers.goal === "writing" && (key.includes("claude") || key.includes("anthropic"))) score += 45;
  if (answers.goal === "coding" && (key.includes("cursor") || key.includes("anysphere"))) score += 50;
  if (answers.goal === "coding" && key.includes("claude")) score += 25;
  if (answers.goal === "research" && key.includes("perplexity")) score += 50;
  if (answers.goal === "research" && key.includes("chatgpt")) score += 15;

  if (answers.style === "chat" && (key.includes("chatgpt") || key.includes("claude"))) score += 20;
  if (answers.style === "editor" && key.includes("cursor")) score += 30;
  if (answers.style === "sources" && key.includes("perplexity")) score += 30;

  if (answers.priority === "budget") {
    score += Math.max(0, 25 - Math.round(product.min_price_irr / 50000));
  }
  if (answers.priority === "quality" && (key.includes("chatgpt") || key.includes("claude"))) score += 15;
  if (answers.priority === "speed" && (key.includes("cursor") || key.includes("perplexity"))) score += 15;

  if (product.stock > 0) score += 5;
  return score;
}

export function FinderQuiz({ products }: { products: Product[] }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const finished = stepIndex >= steps.length;

  const ranked = useMemo(() => {
    if (!finished) return [];
    return [...products]
      .map((product) => ({ product, score: scoreProduct(product, answers) }))
      .sort((a, b) => b.score - a.score);
  }, [finished, products, answers]);

  const currentStep = steps[stepIndex];
  const progress = finished ? 100 : Math.round(((stepIndex + 1) / steps.length) * 100);

  function pickOption(value: string) {
    if (!currentStep) return;
    setAnswers((prev) => ({ ...prev, [currentStep.key]: value }));
    setStepIndex((prev) => prev + 1);
  }

  function reset() {
    setAnswers({});
    setStepIndex(0);
  }

  return (
    <div className="glass-strong rim overflow-hidden rounded-[32px] p-6 sm:p-9">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-ice">
          {finished ? "نتیجه اختصاصی شما" : `مرحله ${faDigits(stepIndex + 1)} از ${faDigits(steps.length)}`}
        </span>
        {stepIndex > 0 ? (
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            شروع مجدد
          </button>
        ) : null}
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
        <motion.div
          className="h-full rounded-full bg-[var(--accent)]"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <AnimatePresence mode="wait">
        {!finished && currentStep ? (
          <motion.div
            key={currentStep.key}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7"
          >
            <h2 className="text-[length:var(--text-section)] font-extrabold leading-[1.3] text-ink">
              {currentStep.title}
            </h2>
            <p className="mt-2 text-[15px] text-ink-muted">{currentStep.subtitle}</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {currentStep.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => pickOption(opt.id)}
                  className="surface glass-hover press flex items-start gap-3.5 rounded-[22px] p-5 text-right"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-ice/12 text-ice">
                    <opt.icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[15px] font-bold text-ink">{opt.label}</span>
                    <span className="mt-1 block text-xs leading-6 text-ink-muted">{opt.desc}</span>
                  </span>
                </button>
              ))}
            </div>

            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="mt-6 mb-10 inline-flex h-10 items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink lg:mb-0"
              >
                <ArrowRight className="size-4" aria-hidden />
                مرحله قبل
              </button>
            ) : null}
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7"
          >
            {ranked[0] ? (
              <div className="surface rounded-[28px] p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/14 px-3 py-1 text-xs font-bold text-mint">
                    <Sparkles className="size-3.5" aria-hidden />
                    بهترین انتخاب برای شما
                  </span>
                  <StatusPill tone={ranked[0].product.stock > 0 ? "mint" : "muted"} dot>
                    {ranked[0].product.stock > 0 ? `${faDigits(ranked[0].product.stock)} موجود` : "ناموجود"}
                  </StatusPill>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <span
                    className="grid size-14 place-items-center rounded-[18px]"
                    style={{ background: `color-mix(in srgb, ${ranked[0].product.accent} 16%, transparent)` }}
                  >
                    <BrandMark brand={ranked[0].product.brand} accent={ranked[0].product.accent} className="size-7" />
                  </span>
                  <div>
                    <h2 className="text-2xl font-extrabold text-ink">{ranked[0].product.name}</h2>
                    <p className="mt-1 text-[15px] text-ink-muted">{ranked[0].product.tagline}</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--separator)] pt-5">
                  <div>
                    <p className="text-xs text-ink-faint">شروع از</p>
                    <p className="tabular text-2xl font-extrabold text-ink">
                      {formatToman(ranked[0].product.min_price_irr)}{" "}
                      <span className="text-sm font-medium text-ink-muted">تومان</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button href={`/products/${ranked[0].product.slug}`} size="lg">
                      مشاهده و خرید
                      <ArrowLeft className="size-4" aria-hidden />
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}

            {ranked.length > 1 ? (
              <div className="mt-6">
                <p className="text-sm font-bold text-ink">سایر گزینه‌های نزدیک</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {ranked.slice(1, 4).map(({ product }) => (
                    <Button
                      key={product.id}
                      href={`/products/${product.slug}`}
                      variant="secondary"
                      className="h-auto justify-start rounded-[20px] p-4 text-right"
                    >
                      <span className="flex w-full items-center gap-3">
                        <span
                          className="grid size-10 shrink-0 place-items-center rounded-[12px]"
                          style={{ background: `color-mix(in srgb, ${product.accent} 15%, transparent)` }}
                        >
                          <BrandMark brand={product.brand} accent={product.accent} className="size-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-ink">{product.name}</span>
                          <span className="tabular block text-xs text-ink-faint">
                            از {formatToman(product.min_price_irr)} تومان
                          </span>
                        </span>
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
