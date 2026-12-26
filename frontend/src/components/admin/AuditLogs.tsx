"use client";

import { History, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDateTime } from "@/lib/format";
import type { AuditLogEntry } from "@/lib/types";

const actionLabels: Record<string, string> = {
  inventory_add: "افزودن موجودی",
  replacement_approve: "تأیید تعویض",
  replacement_reject: "رد تعویض",
  product_create: "ایجاد محصول",
  product_update: "ویرایش محصول",
  plan_create: "ایجاد پلن",
  plan_update: "ویرایش پلن",
  post_create: "ایجاد مقاله",
  post_update: "ویرایش مقاله",
  post_delete: "حذف مقاله",
  category_create: "ایجاد دسته‌بندی",
  review_approve: "انتشار نظر",
  review_hide: "پنهان‌کردن نظر",
  review_delete: "حذف نظر",
  ticket_reply: "پاسخ به تیکت",
  ticket_close: "بستن تیکت",
  notification_retry: "تلاش مجدد اعلان",
  otp_access: "دریافت کد ورود",
};

export function AuditLogs() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setLogs(await api.adminAuditLogs());
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "بارگذاری گزارش‌ها ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <History className="size-4 text-ice" aria-hidden />
            گزارش فعالیت (Audit Log)
          </h2>
          <p className="mt-1.5 text-[12px] text-ink-muted">{faDigits(logs.length)} رویداد اخیر</p>
        </div>
        <Button variant="secondary" size="sm" onClick={load} loading={loading}>
          <RefreshCw className="size-3.5" aria-hidden />
          به‌روزرسانی
        </Button>
      </div>

      <div className="glass overflow-hidden rounded-[24px]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-right text-[13px]">
            <thead className="border-b border-line text-[11px] text-ink-faint">
              <tr>
                <th className="px-4 py-3 font-medium">رویداد</th>
                <th className="px-4 py-3 font-medium">موجودیت</th>
                <th className="px-4 py-3 font-medium">شناسه</th>
                <th className="px-4 py-3 font-medium">جزئیات</th>
                <th className="px-4 py-3 font-medium">زمان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.map((entry) => (
                <tr key={entry.id} className="transition-colors hover:bg-surface-soft">
                  <td className="px-4 py-3 text-ink">{actionLabels[entry.action] ?? entry.action}</td>
                  <td className="px-4 py-3 text-ink-muted">{entry.entity || "—"}</td>
                  <td className="ltr-isolate px-4 py-3 font-mono text-[11px] text-ink-faint" dir="ltr">
                    {entry.entity_id ? entry.entity_id.slice(0, 8) : "—"}
                  </td>
                  <td className="ltr-isolate px-4 py-3 font-mono text-[10.5px] text-ink-faint" dir="ltr">
                    {entry.meta && Object.keys(entry.meta).length > 0 ? JSON.stringify(entry.meta) : "—"}
                  </td>
                  <td className="px-4 py-3 text-ink-faint">{formatDateTime(entry.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && logs.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-ink-muted">هنوز رویدادی ثبت نشده است.</p>
        ) : null}
        {loading ? <p className="px-4 py-8 text-center text-[13px] text-ink-muted">در حال بارگذاری…</p> : null}
      </div>
    </div>
  );
}
