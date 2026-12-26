import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import type { ReactNode } from "react";

import { AmbientBackground } from "@/components/layout/AmbientBackground";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ThemeScript } from "@/components/theme/ThemeScript";
import { ToastProvider } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/auth";

import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "هوش کارت | اکانت هوش مصنوعی با تحویل آنی",
    template: "%s | هوش کارت",
  },
  description:
    "خرید آنی اکانت ChatGPT Plus، Claude Pro، Cursor Pro و سایر ابزارهای هوش مصنوعی با تحویل لحظه‌ای، دریافت خودکار کد ورود و گارانتی تعویض.",
  keywords: ["اکانت هوش مصنوعی", "چت جی پی تی پلاس", "کلود پرو", "کرسر پرو", "هوش کارت"],
  openGraph: {
    title: "هوش کارت | اکانت هوش مصنوعی با تحویل آنی",
    description: "اکانت هوش مصنوعی را در چند ثانیه تحویل بگیرید؛ بدون انتظار، با گارانتی تعویض.",
    type: "website",
    locale: "fa_IR",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#05070c" },
    { media: "(prefers-color-scheme: light)", color: "#f3f6fb" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <ThemeScript />
        <AmbientBackground />
        <ToastProvider>
          <SiteHeader user={user} />
          <main className="relative">{children}</main>
          <SiteFooter />
        </ToastProvider>
      </body>
    </html>
  );
}
