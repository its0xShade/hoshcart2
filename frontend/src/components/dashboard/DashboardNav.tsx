"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Gift, LayoutDashboard, LogOut, Package, Shield, Wallet, Headset } from "lucide-react";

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
      <div className="glass rounded-[24px] p-3">
        <div className="flex items-center gap-3 rounded-2xl bg-surface-soft px-3.5 py-3">
          <span className="grid size-10 place-items-center rounded-full border border-ice/30 bg-ice/10 text-sm font-semibold text-ice">
            {(user.first_name ?? user.email ?? "ک").slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-ink">{user.first_name ?? "کاربر هوش کارت"}</p>
            <p className="ltr-isolate truncate text-[11px] text-ink-faint">{user.email ?? user.telegram_username ?? user.id.slice(0, 8)}</p>
          </div>
        </div>

        <nav className="mt-2 flex gap-1 overflow-x-auto hide-scrollbar lg:flex-col" aria-label="ناوبری داشبورد">
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] transition-colors ${
                  active ? "bg-ice/10 text-ice" : "text-ink-muted hover:bg-surface-soft hover:text-ink"
                }`}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
          {user.is_admin ? (
            <Link
              href="/admin"
              className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] transition-colors ${
                pathname.startsWith("/admin") ? "bg-ice/10 text-ice" : "text-ink-muted hover:bg-surface-soft hover:text-ink"
              }`}
            >
              <Shield className="size-4" aria-hidden />
              پنل ادمین
            </Link>
          ) : null}
        </nav>

        <button
          type="button"
          onClick={logout}
          className="mt-2 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] text-ink-muted transition-colors hover:bg-rose/10 hover:text-rose"
        >
          <LogOut className="size-4" aria-hidden />
          خروج از حساب
        </button>
      </div>
    </aside>
  );
}
