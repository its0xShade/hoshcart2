"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import type { User } from "@/lib/types";

const links = [
  { href: "/products", label: "محصولات" },
  { href: "/compare", label: "مقایسه" },
  { href: "/blog", label: "وبلاگ" },
  { href: "/#how", label: "چطور کار می‌کند" },
  { href: "/#vault", label: "دریافت کد ورود" },
  { href: "/#faq", label: "سوالات پرتکرار" },
];

export function SiteHeader({ user }: { user: User | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={`mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl px-3 transition-all duration-300 sm:px-4 ${
          scrolled ? "glass-strong" : "glass"
        }`}
      >
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="ناوبری اصلی">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="cursor-pointer rounded-xl px-3.5 py-2 text-[13px] text-ink-muted transition-colors duration-200 hover:bg-surface-soft hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle className="me-1" />
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-[13px] text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
              >
                <LayoutDashboard className="size-4" aria-hidden />
                داشبورد
              </Link>
              <span className="grid size-9 place-items-center rounded-full border border-ice/30 bg-ice/10 text-sm font-semibold text-ice">
                {(user.first_name ?? user.email ?? "ک").slice(0, 1)}
              </span>
            </>
          ) : (
            <>
              <Button href="/login" variant="ghost" size="sm">
                ورود
              </Button>
              <Button href="/products" size="sm">
                شروع خرید
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="grid size-10 cursor-pointer place-items-center rounded-xl text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink md:hidden"
          aria-label={open ? "بستن منو" : "باز کردن منو"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>

      {open ? (
        <div className="glass-strong mx-auto mt-2 max-w-6xl rounded-2xl p-3 md:hidden">
          <nav className="flex flex-col" aria-label="ناوبری موبایل">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="cursor-pointer rounded-xl px-4 py-3 text-sm text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-2 flex items-center justify-between border-t border-line px-2 pt-3">
            <span className="text-[12px] text-ink-muted">تم نمایش</span>
            <ThemeToggle />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {user ? (
              <Button href="/dashboard" className="col-span-2">
                داشبورد
              </Button>
            ) : (
              <>
                <Button href="/login" variant="secondary">
                  ورود
                </Button>
                <Button href="/products">شروع خرید</Button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
