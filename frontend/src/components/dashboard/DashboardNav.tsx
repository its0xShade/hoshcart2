"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Gift, Headset, LayoutDashboard, LogOut, Package, Shield, Wallet } from "lucide-react";

import { useToast } from "@/components/ui/Toast";
import type { User } from "@/lib/types";

const items = [
  { href: "/dashboard", label: "نمای کلی", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "سفارش‌های من", icon: Package },
  { href: "/dashboard/wallet", label: "کیف پول", icon: Wallet },
  { href: "/dashboard/referral", label: "دعوت دوستان", icon: Gift },
  { href: "/dashboard/support", label: "پشتیبانی هوشمند", icon: Headset },
];

export function DashboardNav({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast("از حساب خارج شدید", "info");
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="glass rounded-[28px] p-3">
        <div className="flex items-center gap-3 rounded-[20px] bg-[var(--surface-2)] p-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(145deg,#3aa0ff,#5856d6)] text-sm font-bold text-white">
            {(user.first_name ?? user.email ?? "ک").slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{user.first_name ?? "کاربر هوش کارت"}</p>
            <p className="ltr-isolate truncate text-left text-xs text-ink-faint">
              {user.email ?? user.telegram_username ?? user.id.slice(0, 8)}
            </p>
          </div>
        </div>

        <nav className="mt-2 flex gap-1 overflow-x-auto hide-scrollbar lg:flex-col" aria-label="ناوبری داشبورد">
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-sm transition-colors duration-150 ${
                  active
                    ? "bg-ice/12 font-bold text-ice"
                    : "font-medium text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
                }`}
              >
                <item.icon className="size-4 shrink-0" aria-hidden />
                {item.label}
              </Link>
            );
          })}
          {user.is_admin ? (
            <Link
              href="/admin"
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-sm transition-colors duration-150 ${
                pathname.startsWith("/admin")
                  ? "bg-ice/12 font-bold text-ice"
                  : "font-medium text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
              }`}
            >
              <Shield className="size-4 shrink-0" aria-hidden />
              پنل ادمین
            </Link>
          ) : null}
        </nav>

        <button
          type="button"
          onClick={logout}
          className="mt-2 flex min-h-11 w-full items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-sm font-medium text-ink-muted transition-colors duration-150 hover:bg-rose/10 hover:text-rose"
        >
          <LogOut className="size-4 shrink-0" aria-hidden />
          خروج از حساب
        </button>
      </div>
    </aside>
  );
}
