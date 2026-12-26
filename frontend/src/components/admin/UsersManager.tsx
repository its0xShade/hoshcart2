"use client";

import { RefreshCw, Search, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDateTime, formatToman } from "@/lib/format";
import type { User } from "@/lib/types";

export function UsersManager() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await api.adminUsers());
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "بارگذاری کاربران ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((user) =>
      [user.email ?? "", user.first_name ?? "", user.telegram_username ?? "", user.referral_code]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [users, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Users className="size-4 text-ice" aria-hidden />
            کاربران
          </h2>
          <p className="mt-1.5 text-[12px] text-ink-muted">{faDigits(users.length)} کاربر ثبت‌شده</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی ایمیل یا نام…"
              aria-label="جستجوی کاربران"
              className="h-9 w-56 rounded-xl border border-line bg-surface-soft pr-9 pl-3 text-[12.5px] text-ink placeholder:text-ink-faint focus:border-ice/50 focus:outline-none"
            />
          </div>
          <Button variant="secondary" size="sm" onClick={load} loading={loading}>
            <RefreshCw className="size-3.5" aria-hidden />
            به‌روزرسانی
          </Button>
        </div>
      </div>

      <div className="glass overflow-hidden rounded-[24px]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-right text-[13px]">
            <thead className="border-b border-line text-[11px] text-ink-faint">
              <tr>
                <th className="px-4 py-3 font-medium">کاربر</th>
                <th className="px-4 py-3 font-medium">تلگرام</th>
                <th className="px-4 py-3 font-medium">کیف پول</th>
                <th className="px-4 py-3 font-medium">سفارش‌ها</th>
                <th className="px-4 py-3 font-medium">مجموع خرید</th>
                <th className="px-4 py-3 font-medium">نقش</th>
                <th className="px-4 py-3 font-medium">عضویت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((user) => (
                <tr key={user.id} className="transition-colors hover:bg-surface-soft">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{user.first_name || "بدون نام"}</p>
                    <p className="ltr-isolate mt-0.5 text-left text-[11px] text-ink-faint" dir="ltr">
                      {user.email ?? "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {user.telegram_username ? (
                      <span className="ltr-isolate" dir="ltr">
                        @{user.telegram_username}
                      </span>
                    ) : user.telegram_id ? (
                      <span className="tabular">{faDigits(user.telegram_id)}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="tabular px-4 py-3 text-ink">{formatToman(user.wallet_balance)} تومان</td>
                  <td className="tabular px-4 py-3 text-ink-muted">{faDigits(user.orders_count ?? 0)}</td>
                  <td className="tabular px-4 py-3 text-ink">{formatToman(user.total_spent_irr ?? 0)} تومان</td>
                  <td className="px-4 py-3">
                    <StatusPill tone={user.is_admin ? "ice" : "muted"}>{user.is_admin ? "ادمین" : "کاربر"}</StatusPill>
                  </td>
                  <td className="px-4 py-3 text-ink-faint">{formatDateTime(user.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-ink-muted">کاربری پیدا نشد.</p>
        ) : null}
        {loading ? <p className="px-4 py-8 text-center text-[13px] text-ink-muted">در حال بارگذاری…</p> : null}
      </div>
    </div>
  );
}
