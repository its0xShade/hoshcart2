import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Clock, Headset, Mail, Send, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { breadcrumbLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "تماس با ما و پشتیبانی",
  description: "راه‌های ارتباطی با تیم هوش کارت؛ پشتیبانی ۲۴ ساعته هوشمند، تیکت در داشبورد و ربات تلگرام.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
  const channelUsername = process.env.NEXT_PUBLIC_TELEGRAM_CHANNEL;
  const xUrl = process.env.NEXT_PUBLIC_X_URL;
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  const ld = breadcrumbLd([
    { name: "خانه", path: "/" },
    { name: "تماس با ما", path: "/contact" },
  ]);

  return (
    <div className="mx-auto max-w-[1040px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">تماس با ما</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <p className="glass inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          ارتباط با ما
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.28] text-ink">
          همیشه در دسترس شما هستیم
        </h1>
        <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
          برای انتخاب اکانت، پیگیری سفارش، درخواست گارانتی یا خرید سازمانی می‌توانید از یکی از راه‌های زیر با ما در
          ارتباط باشید.
        </p>
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <div className="surface flex flex-col rounded-[28px] p-6">
          <span className="grid size-12 place-items-center rounded-[16px] bg-ice/12 text-ice">
            <Headset className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 text-lg font-bold text-ink">پشتیبانی هوشمند و تیکت</h2>
          <p className="mt-2 text-[15px] leading-8 text-ink-muted">
            سریع‌ترین راه پاسخ‌گویی؛ متصل به اطلاعات سفارش شما در داشبورد.
          </p>
          <div className="mt-auto pt-5">
            <Button href="/dashboard/support" className="w-full">
              شروع گفتگو
            </Button>
          </div>
        </div>

        <div className="surface flex flex-col rounded-[28px] p-6">
          <span className="grid size-12 place-items-center rounded-[16px] bg-ice/12 text-ice">
            <Send className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 text-lg font-bold text-ink">ربات تلگرام</h2>
          <p className="mt-2 text-[15px] leading-8 text-ink-muted">
            دریافت فوری کد ورود، اعلان تمدید و دسترسی سریع از تلگرام.
          </p>
          <div className="mt-auto pt-5 space-y-2">
            {botUsername ? (
              <Button href={`https://t.me/${botUsername.replace(/^@/, "")}`} target="_blank" rel="noreferrer" variant="secondary" className="w-full">
                ورود به ربات
              </Button>
            ) : null}
            {channelUsername ? (
              <Button href={`https://t.me/${channelUsername.replace(/^@/, "")}`} target="_blank" rel="noreferrer" variant="secondary" className="w-full">
                کانال تلگرام
              </Button>
            ) : null}
            {!botUsername && !channelUsername ? (
              <Button href="/dashboard" variant="secondary" className="w-full">
                مشاهده داشبورد
              </Button>
            ) : null}
          </div>
        </div>

        <div className="surface flex flex-col rounded-[28px] p-6">
          <span className="grid size-12 place-items-center rounded-[16px] bg-ice/12 text-ice">
            <Mail className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 text-lg font-bold text-ink">همکاری، ایمیل و سازمانی</h2>
          <p className="mt-2 text-[15px] leading-8 text-ink-muted">
            برای سفارش عمده، تیمی یا همکاری محتوایی با ما هماهنگ کنید.
          </p>
          <div className="mt-auto pt-5 space-y-2">
            {supportEmail ? (
              <Button href={`mailto:${supportEmail}`} variant="secondary" className="w-full">
                <bdi dir="ltr">{supportEmail}</bdi>
              </Button>
            ) : null}
            {xUrl ? (
              <Button href={xUrl} target="_blank" rel="noreferrer" variant="secondary" className="w-full">
                صفحه <bdi dir="ltr">X</bdi>
              </Button>
            ) : null}
            <Button href="/teams" variant="secondary" className="w-full">
              اطلاعات خرید سازمانی
            </Button>
          </div>
        </div>
      </div>

      <div className="glass mt-10 grid gap-4 rounded-[28px] p-6 sm:grid-cols-2 sm:p-8">
        <div className="flex items-start gap-3">
          <Clock className="mt-1 size-5 shrink-0 text-ice" aria-hidden />
          <div>
            <h3 className="font-bold text-ink">ساعات پاسخ‌گویی</h3>
            <p className="mt-1 text-sm leading-7 text-ink-muted">
              هوشیار و سیستم تحویل آنی ۲۴ ساعته در ۷ روز هفته فعال هستند. تیکت‌های تخصصی با اولویت بالا بررسی می‌شوند.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-1 size-5 shrink-0 text-mint" aria-hidden />
          <div>
            <h3 className="font-bold text-ink">پیگیری امن سفارش</h3>
            <p className="mt-1 text-sm leading-7 text-ink-muted">
              برای حفظ امنیت، هیچ‌وقت رمز عبور یا کد ورود خود را برای افراد ناشناس ارسال نکنید؛ فقط از طریق داشبورد
              اقدام کنید.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
