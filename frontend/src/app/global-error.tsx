"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-dvh items-center justify-center bg-[#f2f2f7] p-6 font-sans text-[#0b1526]">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-extrabold">خطای غیرمنتظره رخ داد</h1>
          <p className="mt-2 text-sm text-[#44546b]">لطفاً صفحه را بازنشانی کنید یا دوباره تلاش کنید.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-[#0284c7] px-6 text-sm font-semibold text-white"
          >
            تلاش مجدد
          </button>
        </div>
      </body>
    </html>
  );
}
