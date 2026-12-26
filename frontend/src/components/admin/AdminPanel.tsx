"use client";

import {
  BarChart3,
  BellRing,
  Boxes,
  Check,
  Headset,
  History,
  MessageSquare,
  Newspaper,
  Package,
  PackageSearch,
  RefreshCw,
  Repeat,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AuditLogs } from "@/components/admin/AuditLogs";
import { BlogManager } from "@/components/admin/BlogManager";
import { NotificationsManager } from "@/components/admin/NotificationsManager";
import { ProductsManager } from "@/components/admin/ProductsManager";
import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { SupportManager } from "@/components/admin/SupportManager";
import { UsersManager } from "@/components/admin/UsersManager";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDateTime, formatToman, statusLabel, statusTone } from "@/lib/format";
import type { AdminStats, AdminStatus, InventoryItem, Order, Product, Replacement } from "@/lib/types";

type Tab =
  | "overview"
  | "products"
  | "inventory"
  | "orders"
  | "replacements"
  | "reviews"
  | "support"
  | "users"
  | "notifications"
  | "audit"
  | "blog";

const tabs: { id: Tab; label: string; icon: typeof BarChart3 }[] = [
  { id: "overview", label: "نمای کلی", icon: BarChart3 },
  { id: "products", label: "محصولات", icon: Package },
  { id: "inventory", label: "انبار", icon: Boxes },
  { id: "orders", label: "سفارش‌ها", icon: PackageSearch },
  { id: "replacements", label: "درخواست‌های تعویض", icon: Repeat },
  { id: "reviews", label: "نظرات", icon: MessageSquare },
  { id: "support", label: "پشتیبانی", icon: Headset },
  { id: "users", label: "کاربران", icon: Users },
  { id: "notifications", label: "اعلان‌ها", icon: BellRing },
  { id: "audit", label: "گزارش فعالیت", icon: History },
  { id: "blog", label: "بلاگ", icon: Newspaper },
];

const statusToneMap: Record<string, string> = { available: "mint", reserved: "amber", sold: "ice", disabled: "muted" };
const statusLabelMap: Record<string, string> = { available: "آماده", reserved: "رزرو", sold: "فروخته‌شده", disabled: "غیرفعال" };

export function AdminPanel({ products }: { products: Product[] }) {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [replacements, setReplacements] = useState<Replacement[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const [planId, setPlanId] = useState<string>(products[0]?.plans[0]?.id ?? "");
  const [bulk, setBulk] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [s, o, r, i, st] = await Promise.allSettled([
      api.adminStats(),
      api.adminOrders(),
      api.adminReplacements(),
      api.adminInventory(),
      api.adminStatus(),
    ]);
    if (s.status === "fulfilled") setStats(s.value);
    if (o.status === "fulfilled") setOrders(o.value);
    if (r.status === "fulfilled") setReplacements(r.value);
    if (i.status === "fulfilled") setInventory(i.value);
    if (st.status === "fulfilled") setStatus(st.value);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const maxRevenue = useMemo(() => Math.max(1, ...(stats?.revenue_by_day ?? []).map((d) => d.revenue_irr)), [stats]);

  async function addInventory() {
    const items = bulk
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [email, password, totp_secret, notes] = line.split("|").map((part) => part.trim());
        return { email, password, totp_secret: totp_secret || "", notes: notes || "" };
      })
      .filter((item) => item.email && item.password);
    if (!planId) {
      toast("ابتدا پلن را انتخاب کنید", "error");
      return;
    }
    if (items.length === 0) {
      toast("حداقل یک خط با قالب email|password وارد کنید", "error");
      return;
    }
    setBusy("inventory");
    try {
      const result = await api.adminAddInventory(planId, items);
      toast(`${faDigits(result.added)} اکانت به انبار اضافه شد`, "success");
      setBulk("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "افزودن به انبار ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  async function resolveReplacement(id: string, action: "approve" | "reject") {
    setBusy(id);
    try {
      if (action === "approve") await api.adminApproveReplacement(id);
      else await api.adminRejectReplacement(id);
      toast(action === "approve" ? "تعویض تأیید شد" : "درخواست رد شد", "success");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "عملیات ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">پنل ادمین</h1>
          <p className="mt-2 text-sm text-ink-muted">مدیریت محصولات، انبار، سفارش‌ها، تعویض‌ها، نظرات، پشتیبانی، کاربران، اعلان‌ها، وبلاگ و آمار فروش.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={load} loading={loading}>
          <RefreshCw className="size-3.5" aria-hidden />
          به‌روزرسانی
        </Button>
      </div>

      <div
        className="glass flex gap-1 overflow-x-auto rounded-full p-1.5 hide-scrollbar"
        role="tablist"
        aria-label="بخش‌های پنل ادمین"
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          const index = tabs.findIndex((item) => item.id === tab);
          const next = (index + (event.key === "ArrowLeft" ? 1 : -1) + tabs.length) % tabs.length;
          setTab(tabs[next].id);
          document.getElementById(`admin-tab-${tabs[next].id}`)?.focus();
        }}
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            id={`admin-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)}
            className={`press flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm transition-all duration-200 ${
              tab === item.id ? "bg-[var(--card-bg)] font-bold text-ink shadow-[0_2px_10px_rgba(0,0,0,0.1)]" : "text-ink-muted hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <item.icon className="size-4" aria-hidden />
            {item.label}
            {item.id === "replacements" && stats && stats.pending_replacements > 0 ? (
              <span className="tabular rounded-full bg-amber/15 px-1.5 py-0.5 text-xs text-amber">{faDigits(stats.pending_replacements)}</span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "درآمد کل", value: `${formatToman(stats?.revenue_irr ?? 0)} تومان` },
              { label: "درآمد امروز", value: `${formatToman(stats?.revenue_today_irr ?? 0)} تومان` },
              { label: "سفارش‌های موفق", value: faDigits(stats?.orders_paid ?? 0) },
              { label: "موجودی آماده انبار", value: faDigits(stats?.stock_available ?? 0) },
            ].map((item) => (
              <div key={item.label} className="surface rounded-[24px] p-5">
                <p className="text-xs text-ink-faint">{item.label}</p>
                <p className="tabular mt-2 text-2xl font-extrabold text-ink">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="surface rounded-[24px] p-5 sm:p-6">
            <h2 className="text-base font-bold text-ink">درآمد ۷ روز اخیر</h2>
            <div className="mt-6 flex h-44 items-end gap-2 sm:gap-4">
              {(stats?.revenue_by_day ?? []).map((day) => {
                const height = Math.max(4, Math.round((day.revenue_irr / maxRevenue) * 100));
                return (
                  <div key={day.date} className="flex h-full flex-1 flex-col items-center gap-2">
                    <span className="tabular text-xs text-ink-faint">{day.revenue_irr > 0 ? formatToman(day.revenue_irr) : "۰"}</span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="w-full rounded-t-[8px] bg-[linear-gradient(180deg,var(--accent),color-mix(in_srgb,var(--accent)_50%,transparent))]"
                        style={{ height: `${height}%` }}
                        title={`${day.date}: ${day.revenue_irr}`}
                      />
                    </div>
                    <span className="tabular text-xs text-ink-muted">
                      {new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(new Date(day.date))}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface rounded-[24px] p-5">
              <p className="text-xs text-ink-faint">نرخ لحظه‌ای دلار</p>
              <p className="tabular mt-2 text-lg font-bold text-ink">
                {status ? `${formatToman(status.rate.usd_toman * 10)} تومان` : "ثبت نشده"}
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                {status ? (status.rate.source === "live" ? "نرخ زنده" : status.rate.stale ? "نرخ دستی (آفلاین)" : "نرخ دستی") : ""}
              </p>
            </div>
            <div className="surface rounded-[24px] p-5">
              <p className="text-xs text-ink-faint">کانال‌های اطلاع‌رسانی</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StatusPill tone={status?.email_enabled ? "mint" : "muted"}>
                  {status?.email_enabled ? "ایمیل فعال" : "ایمیل غیرفعال"}
                </StatusPill>
                <StatusPill tone={status?.telegram_enabled ? "mint" : "muted"}>
                  {status?.telegram_enabled ? "تلگرام فعال" : "تلگرام غیرفعال"}
                </StatusPill>
              </div>
              <p className="mt-2 text-xs text-ink-faint">
                {status?.mock_payments ? "درگاه پرداخت آزمایشی" : "درگاه پرداخت واقعی"}
              </p>
            </div>
            <div className="surface rounded-[24px] p-5">
              <p className="text-xs text-ink-faint">محتوای سایت</p>
              <p className="tabular mt-2 text-lg font-bold text-ink">
                {faDigits(status?.counts.posts ?? 0)} مقاله، {faDigits(status?.counts.reviews ?? 0)} نظر
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                {faDigits(status?.counts.products ?? 0)} محصول، {faDigits(status?.counts.plans ?? 0)} پلن
              </p>
            </div>
            <div className="surface rounded-[24px] p-5">
              <p className="text-xs text-ink-faint">کاربران و سفارش‌ها</p>
              <p className="tabular mt-2 text-lg font-bold text-ink">
                {faDigits(status?.counts.users ?? 0)} کاربر، {faDigits(status?.counts.orders ?? 0)} سفارش
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                {faDigits(status?.counts.open_tickets ?? 0)} تیکت باز، محیط: {status?.environment ?? "ثبت نشده"}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "products" ? <ProductsManager products={products} /> : null}

      {tab === "inventory" ? (
        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="surface rounded-[24px] p-5 sm:p-6">
            <h2 className="text-base font-bold text-ink">افزودن اکانت به انبار</h2>
            <p className="mt-1.5 text-[13px] leading-6 text-ink-muted">
              هر خط یک اکانت با قالب <span className="ltr-isolate text-ink">email|password|totp_secret|notes</span>، اطلاعات قبل از ذخیره با AES-256-GCM رمزنگاری می‌شود.
            </p>
            <label htmlFor="plan" className="mt-4 mb-1.5 block text-[13px] text-ink-muted">
              پلن
            </label>
            <select
              id="plan"
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="field cursor-pointer"
            >
              {products.map((product) => (
                <optgroup key={product.id} label={product.name}>
                  {product.plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {product.name} / {plan.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <label htmlFor="bulk" className="mt-4 mb-1.5 block text-[13px] text-ink-muted">
              اکانت‌ها
            </label>
            <textarea
              id="bulk"
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
              dir="ltr"
              rows={7}
              placeholder={"user1@example.com|Passw0rd!|JBSWY3DPEHPK3PXP|note\nuser2@example.com|Passw0rd!"}
              className="field h-auto min-h-32 py-3 font-mono text-[13px] leading-6"
            />
            <Button onClick={addInventory} loading={busy === "inventory"} className="mt-4 w-full">
              افزودن به انبار
            </Button>
          </div>

          <div className="surface rounded-[24px] p-5 sm:p-6">
            <h2 className="text-base font-bold text-ink">موجودی انبار</h2>
            <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pe-1">
              {inventory.length === 0 ? (
                <p className="text-sm text-ink-muted">آیتمی در انبار نیست.</p>
              ) : (
                inventory.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 border-b border-line py-3 text-sm">
                    <span className="ltr-isolate font-mono text-ink-faint">{item.id.slice(0, 8)}</span>
                    <span className="text-ink-muted">{formatDateTime(item.created_at)}</span>
                    <StatusPill tone={statusToneMap[item.status] ?? "muted"}>{statusLabelMap[item.status] ?? item.status}</StatusPill>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {tab === "orders" ? (
        <div>
          <div className="surface hidden overflow-hidden rounded-[24px] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-[var(--separator)] text-xs text-ink-faint">
                  <tr>
                    <th className="px-4 py-3 font-medium">محصول</th>
                    <th className="px-4 py-3 font-medium">پلن</th>
                    <th className="px-4 py-3 font-medium">مبلغ</th>
                    <th className="px-4 py-3 font-medium">روش</th>
                    <th className="px-4 py-3 font-medium">وضعیت</th>
                    <th className="px-4 py-3 font-medium">تاریخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--separator)]">
                  {orders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-[var(--surface-2)]">
                      <td className="px-4 py-3 font-medium text-ink">{order.product_name}</td>
                      <td className="px-4 py-3 text-ink-muted">{order.plan_name}</td>
                      <td className="tabular px-4 py-3 text-ink">{formatToman(order.amount_irr)}</td>
                      <td className="px-4 py-3 text-ink-muted">{order.payment_method}</td>
                      <td className="px-4 py-3">
                        <StatusPill tone={statusTone(order.status)}>{statusLabel(order.status)}</StatusPill>
                      </td>
                      <td className="px-4 py-3 text-ink-faint">{formatDateTime(order.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {orders.length === 0 ? <p className="px-4 py-8 text-center text-sm text-ink-muted">سفارشی ثبت نشده است.</p> : null}
          </div>

          <div className="space-y-2.5 md:hidden">
            {orders.map((order) => (
              <div key={order.id} className="surface rounded-[20px] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{order.product_name}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{order.plan_name}</p>
                  </div>
                  <StatusPill tone={statusTone(order.status)}>{statusLabel(order.status)}</StatusPill>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-xs text-ink-faint">
                  <span className="tabular font-semibold text-ink">{formatToman(order.amount_irr)} تومان</span>
                  <span>{formatDateTime(order.created_at)}</span>
                </div>
              </div>
            ))}
            {orders.length === 0 ? (
              <div className="surface rounded-[20px] p-8 text-center text-sm text-ink-muted">سفارشی ثبت نشده است.</div>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "reviews" ? <ReviewsManager /> : null}

      {tab === "support" ? <SupportManager /> : null}

      {tab === "users" ? <UsersManager /> : null}

      {tab === "notifications" ? <NotificationsManager /> : null}

      {tab === "audit" ? <AuditLogs /> : null}

      {tab === "blog" ? <BlogManager /> : null}

      {tab === "replacements" ? (
        <div className="space-y-3">
          {replacements.length === 0 ? (
            <div className="surface rounded-[24px] p-8 text-center text-sm text-ink-muted">درخواست تعویضی ثبت نشده است.</div>
          ) : (
            replacements.map((request) => (
              <div key={request.id} className="surface flex flex-col gap-3 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="ltr-isolate font-mono text-[13px] text-ink-muted">#{request.order_id.slice(0, 8)}</span>
                    <StatusPill tone={request.status === "pending" ? "amber" : request.status === "approved" ? "mint" : "muted"}>
                      {request.status === "pending" ? "در انتظار بررسی" : request.status === "approved" ? "تأییدشده" : "ردشده"}
                    </StatusPill>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink">{request.reason || "بدون توضیح"}</p>
                  <p className="mt-1 text-xs text-ink-faint">{formatDateTime(request.created_at)}</p>
                </div>
                {request.status === "pending" ? (
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" onClick={() => resolveReplacement(request.id, "approve")} loading={busy === request.id}>
                      <Check className="size-3.5" aria-hidden />
                      تأیید و تعویض
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => resolveReplacement(request.id, "reject")} loading={busy === request.id}>
                      <X className="size-3.5" aria-hidden />
                      رد
                    </Button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
