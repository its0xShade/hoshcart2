"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/Button";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-lg flex-col items-center justify-center px-5 py-24 text-center">
      <div className="glass-strong rim w-full rounded-[32px] p-8">
        <span className="mx-auto grid size-14 place-items-center rounded-[18px] bg-rose/12 text-rose">
          <AlertTriangle className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold text-ink">مشکلی پیش آمد</h1>
        <p className="mt-2 text-sm leading-7 text-ink-muted">
          متأسفانه در بارگذاری این صفحه خطایی رخ داد. می‌توانید دوباره تلاش کنید یا به صفحه اصلی برگردید.
        </p>
        {error.digest ? (
          <p className="ltr-isolate mt-3 font-mono text-xs text-ink-faint">Ref: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={reset}>
            <RotateCcw className="size-4" aria-hidden />
            تلاش مجدد
          </Button>
          <Button variant="secondary" href="/">
            بازگشت به خانه
          </Button>
        </div>
      </div>
    </div>
  );
}
