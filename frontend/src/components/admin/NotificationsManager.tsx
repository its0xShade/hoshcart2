"use client";

import { BellRing, RefreshCw, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDateTime } from "@/lib/format";
import type { AdminNotification } from "@/lib/types";

type Filter = "all" | "pending" | "sent" | "failed";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "pending", label: "در انتظار" },
  { id: "sent", label: "ارسال‌شده" },
  { id: "failed", label: "ناموفق" },
];

const kindLabels: Record<string, string> = {
  order_paid: "پرداخت سفارش",
  renewal_reminder: "یادآوری تمدید",
  renewal_confirmed: "تمدید اشتراک",
  replacement_requested: "درخواست تعویض",
  support_reply: "پاسخ پشتیبانی",
  escalation: "ارجاع به ادمین",
  admin_new_order: "سفارش جدید (ادمین)",
};

const statusTone: Record<string, string> = { pending: "amber", sent: "mint", failed: "rose" };
const statusLabel: Record<string, string> = { pending: "در انتظار", sent: "ارسال‌شده", failed: "ناموفق" };

export function NotificationsManager() {
  const { toast } = useToast();
  const [items, setItems] = useState<AdminNotification[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (current: Filter) => {
    setLoading(true);
    try {
      setItems(await api.adminNotifications(current === "all" ? undefined : current));
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "بارگذاری اعلان‌ها ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  async function retry(id: string) {
    setBusy(id);
    try {
      await api.adminRetryNotification(id);
      toast("اعلان برای ارسال مجدد در صف قرار گرفت", "success");
      await load(filter);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "تلاش مجدد ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <BellRing className="size-4 text-ice" aria-hidden />
            اعلان‌ها (ایمیل و تلگرام)
          </h2>
          <p className="mt-1.5 text-[13px] text-ink-muted">{faDigits(items.length)} اعلان در این فیلتر</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="glass flex gap-1 rounded-[18px] p-1">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={filter === item.id}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-[18px] px-3 py-1.5 text-[13px] transition-colors sm:min-h-9 ${
                  filter === item.id ? "bg-ice/10 text-ice" : "text-ink-muted hover:bg-surface-soft hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={() => load(filter)} loading={loading}>
            <RefreshCw className="size-3.5" aria-hidden />
            به‌روزرسانی
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="glass rounded-[18px] p-8 text-center text-sm text-ink-muted">در حال بارگذاری…</div>
      ) : items.length === 0 ? (
        <div className="glass rounded-[18px] p-8 text-center text-sm text-ink-muted">اعلانی در این فیلتر نیست.</div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.id} className="glass flex flex-col gap-3 rounded-[18px] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink">{kindLabels[item.kind] ?? item.kind}</span>
                  <StatusPill tone={statusTone[item.status] ?? "muted"}>{statusLabel[item.status] ?? item.status}</StatusPill>
                  {item.email ? (
                    <span className="ltr-isolate text-xs text-ink-muted" dir="ltr">
                      {item.email}
                    </span>
                  ) : null}
                  {item.telegram_id ? (
                    <span className="tabular text-xs text-ink-faint">تلگرام: {faDigits(item.telegram_id)}</span>
                  ) : null}
                </div>
                <p className="mt-1.5 line-clamp-1 text-xs text-ink-faint">
                  {typeof item.payload?.product_name === "string" ? `${item.payload.product_name}، ` : ""}
                  {typeof item.payload?.subject === "string" ? item.payload.subject : ""}
                  {typeof item.payload?.message === "string" ? item.payload.message : ""}
                </p>
                <p className="mt-1 text-xs text-ink-faint">
                  ایجاد: {formatDateTime(item.created_at)}
                  {item.sent_at ? `، ارسال: ${formatDateTime(item.sent_at)}` : ""}
                </p>
              </div>
              {item.status !== "sent" ? (
                <Button size="sm" variant="secondary" onClick={() => retry(item.id)} loading={busy === item.id} className="shrink-0">
                  <RotateCcw className="size-3.5" aria-hidden />
                  تلاش مجدد
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
