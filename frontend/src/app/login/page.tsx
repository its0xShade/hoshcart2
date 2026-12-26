import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound, ShieldCheck, Zap } from "lucide-react";

import { AuthForm } from "@/components/auth/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "ورود و ثبت‌نام" };

type Props = { searchParams: Promise<{ next?: string; ref?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, ref } = await searchParams;
  const user = await getCurrentUser();
  const safeNext = next && next.startsWith("/") ? next : "/dashboard";
  if (user) redirect(safeNext);

  return (
    <div className="mx-auto grid min-h-[80vh] max-w-6xl items-center gap-12 px-5 pt-28 pb-16 sm:pt-32 lg:grid-cols-2">
      <div className="hidden lg:block">
        <p className="text-[12px] font-medium text-ice">هوش کارت</p>
        <h2 className="text-balance mt-3 text-4xl font-bold leading-[1.4] tracking-tight">
          اکانت هوش مصنوعی‌ات را
          <br />
          <span className="text-gradient">همین حالا</span> تحویل بگیر.
        </h2>
        <p className="mt-4 max-w-md text-sm leading-8 text-ink-muted">
          با ورود به حساب، سفارش‌ها، کیف پول و کد ورود اکانت‌ها در یک داشبورد امن در دسترس شماست.
        </p>
        <ul className="mt-8 space-y-4 text-sm text-ink-muted">
          <li className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-ice">
              <Zap className="size-4" aria-hidden />
            </span>
            تحویل آنی بلافاصله پس از پرداخت
          </li>
          <li className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-ice">
              <KeyRound className="size-4" aria-hidden />
            </span>
            دریافت خودکار کد ورود (2FA)
          </li>
          <li className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface-soft text-mint">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            گارانتی تعویض در طول دوره اشتراک
          </li>
        </ul>
      </div>
      <div className="flex justify-center lg:justify-start">
        <AuthForm next={safeNext} referral={ref} />
      </div>
    </div>
  );
}
