"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, Home, Newspaper, Scale, ShoppingBag } from "lucide-react";

import { useAuth } from "@/components/auth/AuthProvider";
import type { User } from "@/lib/types";

const hiddenPrefixes = ["/products/", "/buy/", "/orders/", "/pay/", "/login", "/admin", "/dashboard"];

export function BottomTabBar({ user: userProp }: { user?: User | null } = {}) {
  const { user: authUser } = useAuth();
  const user = userProp ?? authUser;
  const pathname = usePathname();
  if (hiddenPrefixes.some((prefix) => pathname.startsWith(prefix))) return null;

  const items = [
    { href: "/", label: "خانه", icon: Home, match: (p: string) => p === "/" },
    { href: "/products", label: "محصولات", icon: ShoppingBag, match: (p: string) => p.startsWith("/products") },
    { href: "/compare", label: "مقایسه", icon: Scale, match: (p: string) => p.startsWith("/compare") },
    { href: "/blog", label: "وبلاگ", icon: Newspaper, match: (p: string) => p.startsWith("/blog") },
    {
      href: user ? "/dashboard" : "/login",
      label: user ? "حساب" : "ورود",
      icon: CircleUserRound,
      match: (p: string) => p.startsWith("/dashboard") || p.startsWith("/login"),
    },
  ];

  return (
    <nav
      aria-label="ناوبری موبایل"
      className="glass-strong safe-bottom fixed inset-x-3 bottom-3 z-[290] mx-auto flex h-16 max-w-md items-center justify-around rounded-full px-2 lg:hidden"
    >
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`press flex min-w-14 flex-col items-center justify-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
              active ? "text-ice" : "text-ink-faint hover:text-ink"
            }`}
          >
            <span
              className={`grid h-7 w-11 place-items-center rounded-full transition-colors ${
                active ? "bg-ice/12" : ""
              }`}
            >
              <item.icon className="size-[19px]" aria-hidden />
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
