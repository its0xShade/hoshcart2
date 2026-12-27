"use client";

import { BadgeCheck, Ban, CheckCircle2, RefreshCw, Search, Users } from "lucide-react";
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

  const toggleStatus = useCallback(
    async (user: User) => {
      const next = user.is_active === false;
      try {
        const updated = await api.adminSetUserStatus(user.id, next);
        setUsers((prev) => prev.map((item) => (item.id === user.id ? { ...item, is_active: updated.is_active } : item)));
        toast(next ? "حساب کاربر فعال شد" : "حساب کاربر مسدود شد", "success");
      } catch (error) {
        toast(error instanceof ApiError ? error.message : "تغییر وضعیت کاربر ناموفق بود", "error");
      }
    },
    [toast],
  );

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
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <span className="grid size-9 place-items-center rounded-[12px] bg-ice/10 text-ice">
              <Users className="size-[18px]" aria-hidden />
            </span>
            کاربران
          </h2>
          <p className="mt-1.5 text-[13px] text-ink-muted">{faDigits(users.length)} کاربر ثبت‌شده</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-ink-faint"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی ایمیل یا نام…"
              aria-label="جستجوی کاربران"
              className="field h-11 w-52 text-sm sm:w-60"
              style={{ paddingInlineStart: 38 }}
            />
          </div>
          <Button variant="secondary" size="sm" onClick={load} loading={loading}>
            <RefreshCw className="size-3.5" aria-hidden />
            به‌روزرسانی
          </Button>
        </div>
      </div>

      <div className="surface hidden overflow-hidden rounded-[24px] md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-[var(--separator)] text-xs text-ink-faint">
              <tr>
                <th className="px-4 py-3 font-medium">کاربر</th>
                <th className="px-4 py-3 font-medium">تلگرام</th>
                <th className="px-4 py-3 font-medium">کیف پول</th>
                <th className="px-4 py-3 font-medium">سفارش‌ها</th>
                <th className="px-4 py-3 font-medium">مجموع خرید</th>
                <th className="px-4 py-3 font-medium">نقش</th>
                <th className="px-4 py-3 font-medium">وضعیت</th>
                <th className="px-4 py-3 font-medium">عضویت</th>
                <th className="px-4 py-3 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--separator)]">
              {filtered.map((user) => {
                const active = user.is_active !== false;
                return (
                <tr key={user.id} className="transition-colors hover:bg-[var(--surface-2)]">
                  <td className="px-4 py-3">
                    <p className="flex items-center gap-1.5 font-semibold text-ink">
                      <span>{user.first_name || "بدون نام"}</span>
                      {user.email_verified ? (
                        <BadgeCheck className="size-3.5 text-mint" aria-label="ایمیل تأییدشده" />
                      ) : null}
                    </p>
                    <p className="ltr-isolate mt-0.5 text-left text-xs text-ink-faint" dir="ltr">
                      {user.email ?? "ثبت نشده"}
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
                      "ثبت نشده"
                    )}
                  </td>
                  <td className="tabular px-4 py-3 text-ink">{formatToman(user.wallet_balance)} تومان</td>
                  <td className="tabular px-4 py-3 text-ink-muted">{faDigits(user.orders_count ?? 0)}</td>
                  <td className="tabular px-4 py-3 text-ink">{formatToman(user.total_spent_irr ?? 0)} تومان</td>
                  <td className="px-4 py-3">
                    <StatusPill tone={user.is_admin ? "ice" : "muted"}>{user.is_admin ? "ادمین" : "کاربر"}</StatusPill>
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill tone={active ? "mint" : "rose"}>{active ? "فعال" : "مسدود"}</StatusPill>
                  </td>
                  <td className="px-4 py-3 text-ink-faint">{formatDateTime(user.created_at)}</td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm" onClick={() => void toggleStatus(user)}>
                      {active ? (
                        <>
                          <Ban className="size-3.5" aria-hidden />
                          مسدودسازی
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="size-3.5" aria-hidden />
                          فعال‌سازی
                        </>
                      )}
                    </Button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!loading && filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-muted">کاربری پیدا نشد.</p>
        ) : null}
        {loading ? <p className="px-4 py-8 text-center text-sm text-ink-muted">در حال بارگذاری…</p> : null}
      </div>

      <div className="space-y-2.5 md:hidden">
        {filtered.map((user) => (
          <div key={user.id} className="surface rounded-[20px] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{user.first_name || "بدون نام"}</p>
                <p className="ltr-isolate mt-0.5 truncate text-left text-xs text-ink-faint" dir="ltr">
                  {user.email ?? "ثبت نشده"}
                </p>
              </div>
              <StatusPill tone={user.is_admin ? "ice" : "muted"}>{user.is_admin ? "ادمین" : "کاربر"}</StatusPill>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-[12px] bg-[var(--surface-2)] px-3 py-2">
                <p className="text-ink-faint">کیف پول</p>
                <p className="tabular mt-0.5 font-semibold text-ink">{formatToman(user.wallet_balance)} تومان</p>
              </div>
              <div className="rounded-[12px] bg-[var(--surface-2)] px-3 py-2">
                <p className="text-ink-faint">سفارش‌ها</p>
                <p className="tabular mt-0.5 font-semibold text-ink">{faDigits(user.orders_count ?? 0)}</p>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] text-ink-faint">عضویت: {formatDateTime(user.created_at)}</p>
          </div>
        ))}
        {!loading && filtered.length === 0 ? (
          <div className="surface rounded-[20px] p-8 text-center text-sm text-ink-muted">کاربری پیدا نشد.</div>
        ) : null}
        {loading ? (
          <div className="surface rounded-[20px] p-8 text-center text-sm text-ink-muted">در حال بارگذاری…</div>
        ) : null}
      </div>
    </div>
  );
}
