import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import type { ReactNode } from "react";

import { AuthProvider } from "@/components/auth/AuthProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { AmbientBackground } from "@/components/layout/AmbientBackground";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { HideOnAuth } from "@/components/layout/HideOnAuth";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SupportFab } from "@/components/layout/SupportFab";
import { ThemeScript } from "@/components/theme/ThemeScript";
import { ToastProvider } from "@/components/ui/Toast";
import { siteUrl } from "@/lib/seo";

import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "هوش کارت | اکانت هوش مصنوعی با تحویل آنی",
    template: "%s | هوش کارت",
  },
  description:
    "خرید آنی اکانت ChatGPT Plus، Claude Pro، Cursor Pro و سایر ابزارهای هوش مصنوعی با تحویل لحظه‌ای، دریافت خودکار کد ورود و گارانتی تعویض.",
  keywords: ["اکانت هوش مصنوعی", "چت جی پی تی پلاس", "کلود پرو", "کرسر پرو", "هوش کارت"],
  applicationName: "هوش کارت",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "هوش کارت | اکانت هوش مصنوعی با تحویل آنی",
    description: "اکانت هوش مصنوعی را در چند ثانیه تحویل بگیرید؛ بدون انتظار، با گارانتی تعویض.",
    type: "website",
    locale: "fa_IR",
    siteName: "هوش کارت",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "هوش کارت | اکانت هوش مصنوعی با تحویل آنی",
    description: "اکانت هوش مصنوعی را در چند ثانیه تحویل بگیرید؛ بدون انتظار، با گارانتی تعویض.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={vazirmatn.variable}
      data-theme="light"
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <ThemeScript />
        <AmbientBackground />
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-[600] focus:rounded-full focus:bg-[var(--accent)] focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          رفتن به محتوای اصلی
        </a>
        <AuthProvider>
          <CartProvider>
          <ToastProvider>
            <HideOnAuth>
              <SiteHeader />
            </HideOnAuth>
            <main id="main" tabIndex={-1} className="relative outline-none">
              {children}
            </main>
            <HideOnAuth>
              <SiteFooter />
            </HideOnAuth>
            <BottomTabBar />
            <SupportFab />
          </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
