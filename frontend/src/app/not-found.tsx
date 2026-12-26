import { Compass } from "lucide-react";

import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 pb-16 pt-28 text-center sm:pt-36">
      <div className="glass-strong rim w-full rounded-[32px] px-6 py-12 sm:px-10">
        <p className="text-gradient font-display text-[72px] font-extrabold leading-none sm:text-[96px]">۴۰۴</p>
        <span className="mx-auto mt-4 grid size-12 place-items-center rounded-[16px] bg-ice/10 text-ice">
          <Compass className="size-6" aria-hidden />
        </span>
        <h1 className="mt-5 text-[length:var(--text-section)] font-extrabold text-ink">صفحه پیدا نشد</h1>
        <p className="mx-auto mt-3 max-w-[42ch] text-[15px] leading-8 text-ink-muted">
          آدرسی که وارد کردید وجود ندارد یا حذف شده است. می‌توانید از صفحه اصلی یا کاتالوگ محصولات ادامه دهید.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <Button href="/" variant="secondary">
            صفحه اصلی
          </Button>
          <Button href="/products">مشاهده محصولات</Button>
        </div>
      </div>
    </div>
  );
}
