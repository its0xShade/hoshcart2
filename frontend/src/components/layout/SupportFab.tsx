"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Headset } from "lucide-react";

const hiddenPrefixes = ["/login", "/admin", "/dashboard/support", "/pay/"];

export function SupportFab() {
  const pathname = usePathname();
  if (hiddenPrefixes.some((p) => pathname.startsWith(p))) return null;
  const hideOnMobile = pathname.startsWith("/products/") || pathname.startsWith("/buy/");

  return (
    <Link
      href="/dashboard/support"
      aria-label="گفتگو با پشتیبانی ۲۴ ساعته هوشیار"
      className={`glass-strong press fixed bottom-24 end-4 z-[270] items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink shadow-[0_14px_34px_-10px_rgba(0,0,0,0.28)] transition-transform hover:scale-105 lg:bottom-6 lg:end-6 ${
        hideOnMobile ? "hidden lg:inline-flex h-12" : "inline-flex h-12"
      }`}
    >
      <span className="relative grid size-7 place-items-center rounded-full bg-[var(--accent)] text-white">
        <Headset className="size-4" aria-hidden />
        <span
          className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full border-2 border-[var(--card-bg)] bg-mint"
          aria-hidden
        />
      </span>
      <span className="hidden sm:inline">پشتیبانی هوشیار</span>
    </Link>
  );
}
