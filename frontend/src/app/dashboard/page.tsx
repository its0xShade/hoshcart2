import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Gift,
  Headset,
  KeyRound,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { serverFetch } from "@/lib/api";
import { getCurrentUser, getToken } from "@/lib/auth";
import { daysLeft, faDigits, formatDateTime, formatToman, statusLabel, statusTone } from "@/lib/format";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "حساب کاربری من" };
export const dynamic = "force-dynamic";

const quickActions = [
  { href: "/dashboard/orders", title: "سفارش‌های من", desc: "مشاهده اطلاعات و کد ورود", icon: Package, accent: "text-ice bg-ice/12" },
  { href: "/dashboard/wallet", title: "کیف پول", desc: "شارژ سریع و تاریخچه تراکنش", icon: Wallet, accent: "text-mint bg-mint/12" },
  { href: "/dashboard/referral", title: "دعوت دوستان", desc: "کد اختصاصی و دریافت پاداش", icon: Gift, accent: "text-amber bg-amber/12" },
  { href: "/dashboard/support", title: "پشتیبانی ۲۴/۷", desc: "هوشیار و تیکت انسانی", icon: Headset, accent: "text-ice bg-ice/12" },
];

export default async function DashboardPage() {
  const [user, token] = await Promise.all([getCurrentUser(), getToken()]);
  const orders = (await serverFetch<Order[]>("/orders", { token })) ?? [];
  if (!user) return null;

  const active = orders.filter((o) => o.status === "delivered" && o.expires_at && new Date(o.expires_at) > new Date());
  const recent = orders.slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Hero profile banner */}
      <section className="glass-strong rim relative overflow-hidden rounded-[30px] p-6 sm:p-7">
        <div
          className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full opacity-35 blur-3xl"
          style={{ background: "var(--accent)" }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-[22px] bg-[linear-gradient(145deg,#3aa0ff_0%,#0071e3_48%,#5856d6_100%)] text-2xl font-extrabold text-white shadow-[0_14px_30px_-10px_rgba(0,113,227,0.7)]">
              {(user.first_name ?? user.email ?? "ک").slice(0, 1)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-extrabold text-ink">
                  سلام{user.first_name ? `، ${user.first_name}` : ""}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-mint/14 px-2.5 py-0.5 text-[11px] font-bold text-mint">
                  <BadgeCheck className="size-3.5" aria-hidden />
                  حساب فعال
                </span>
              </div>
              <p className="ltr-isolate mt-1 truncate text-right text-sm text-ink-muted">
                {user.email ?? user.telegram_username ?? "کاربر هوش کارت"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button href="/products" size="sm">
              <ShoppingBag className="size-4" aria-hidden />
              خرید اکانت جدید
            </Button>
            <Button href="/dashboard/wallet" variant="secondary" size="sm">
              <Wallet className="size-4" aria-hidden />
              شارژ کیف پول
            </Button>
          </div>
        </div>
      </section>

      {/* KPI stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface rounded-[24px] p-5">
          <span className="grid size-10 place-items-center rounded-[13px] bg-mint/12 text-mint">
            <Sparkles className="size-[18px]" aria-hidden />
          </span>
          <p className="mt-4 text-xs text-ink-faint">اشتراک‌های فعال</p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink">{faDigits(active.length)}</p>
        </div>

        <Link href="/dashboard/orders" className="surface glass-hover block rounded-[24px] p-5">
          <span className="grid size-10 place-items-center rounded-[13px] bg-ice/10 text-ice">
            <Package className="size-[18px]" aria-hidden />
          </span>
          <p className="mt-4 text-xs text-ink-faint">کل سفارش‌ها</p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink">{faDigits(orders.length)}</p>
        </Link>

        <Link href="/dashboard/wallet" className="surface glass-hover block rounded-[24px] p-5">
          <span className="grid size-10 place-items-center rounded-[13px] bg-ice/10 text-ice">
            <Wallet className="size-[18px]" aria-hidden />
          </span>
          <p className="mt-4 text-xs text-ink-faint">موجودی کیف پول</p>
          <p className="tabular mt-1 text-2xl font-extrabold text-ink">
            {formatToman(user.wallet_balance)} <span className="text-xs font-medium text-ink-muted">تومان</span>
          </p>
        </Link>

        <Link href="/dashboard/referral" className="surface glass-hover block rounded-[24px] p-5">
          <span className="grid size-10 place-items-center rounded-[13px] bg-amber/12 text-amber">
            <Gift className="size-[18px]" aria-hidden />
          </span>
          <p className="mt-4 text-xs text-ink-faint">کد دعوت اختصاصی</p>
          <p className="ltr-isolate mt-1 text-right font-mono text-xl font-bold text-ink">{user.referral_code}</p>
        </Link>
      </div>

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {quickActions.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="glass glass-hover flex items-center gap-3.5 rounded-[22px] p-4"
          >
            <span className={`grid size-11 shrink-0 place-items-center rounded-[14px] ${action.accent}`}>
              <action.icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{action.title}</p>
              <p className="truncate text-xs text-ink-faint">{action.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Active subscriptions */}
      {active.length > 0 ? (
        <section className="glass-strong rim rounded-[28px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <KeyRound className="size-4 text-mint" aria-hidden />
              اشتراک‌های فعال و دریافت کد ورود
            </h2>
            <Link href="/dashboard/orders" className="inline-flex h-9 items-center text-sm font-semibold text-ice">
              همه سفارش‌ها
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {active.slice(0, 4).map((order) => {
              const left = daysLeft(order.expires_at);
              const pct = Math.min(100, Math.max(6, Math.round((left / 30) * 100)));
              return (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}`}
                  className="surface glass-hover flex flex-col justify-between gap-3 rounded-[20px] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{order.product_name}</p>
                      <p className="mt-0.5 text-xs text-ink-faint">{order.plan_name}</p>
                    </div>
                    <StatusPill tone="mint" dot>
                      {faDigits(left)} روز مانده
                    </StatusPill>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div className="h-full rounded-full bg-mint" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ice">
                    دریافت کد ورود و مدیریت
                    <ArrowLeft className="size-3.5" aria-hidden />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Recent orders */}
      <section className="surface rounded-[28px] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <Package className="size-4 text-ice" aria-hidden />
            سفارش‌های اخیر
          </h2>
          <Link href="/dashboard/orders" className="inline-flex h-9 items-center text-sm font-semibold text-ice">
            مشاهده همه
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="mt-5 rounded-[22px] border border-dashed border-[var(--separator-strong)] px-5 py-10 text-center">
            <p className="text-[15px] font-semibold text-ink">هنوز سفارشی ثبت نکرده‌اید</p>
            <p className="mt-1.5 text-sm text-ink-muted">اولین اکانت هوش مصنوعی خود را با تحویل آنی تهیه کنید.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button href="/products" size="sm">
                مشاهده محصولات
              </Button>
              <Button href="/finder" variant="secondary" size="sm">
                انتخاب هوشمند اکانت
              </Button>
            </div>
          </div>
        ) : (
          <ul className="mt-3 space-y-1">
            {recent.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/orders/${order.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-[16px] px-3 py-3 transition-colors duration-150 hover:bg-[var(--surface-2)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {order.product_name}
                      <span className="font-normal text-ink-muted"> / {order.plan_name}</span>
                    </p>
                    <p className="mt-1 text-xs text-ink-faint">{formatDateTime(order.created_at)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="tabular hidden text-sm text-ink-muted sm:block">
                      {formatToman(order.amount_irr)} تومان
                    </span>
                    <StatusPill tone={statusTone(order.status)}>{statusLabel(order.status)}</StatusPill>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Account security note */}
      <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-5 py-4 text-sm text-ink-muted">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="size-4 shrink-0 text-mint" aria-hidden />
          اطلاعات اکانت‌های تحویل‌شده فقط در داشبورد شما نمایش داده می‌شود.
        </span>
        <Link href="/warranty" className="text-xs font-semibold text-ice hover:underline">
          مشاهده شرایط گارانتی
        </Link>
      </div>
    </div>
  );
}
