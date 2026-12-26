import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <span className="grid size-14 place-items-center rounded-2xl border border-line bg-surface-soft text-ice">
        <Compass className="size-6" aria-hidden />
      </span>
      <h1 className="mt-6 text-3xl font-bold tracking-tight">صفحه پیدا نشد</h1>
      <p className="mt-3 text-sm leading-7 text-ink-muted">
        آدرسی که وارد کردید وجود ندارد یا حذف شده است. می‌توانید از صفحه اصلی یا کاتالوگ محصولات ادامه دهید.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="glass inline-flex h-11 cursor-pointer items-center rounded-[14px] px-5 text-sm text-ink transition-colors hover:border-ice/40">
          صفحه اصلی
        </Link>
        <Link href="/products" className="inline-flex h-11 cursor-pointer items-center rounded-[14px] bg-gradient-to-b from-ice to-ice-strong px-5 text-sm font-medium text-on-ice">
          مشاهده محصولات
        </Link>
      </div>
    </div>
  );
}
