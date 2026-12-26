"use client";

import { BadgeCheck, Check, EyeOff, MessageSquare, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { StarRating } from "@/components/products/StarRating";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDateTime } from "@/lib/format";
import type { Review } from "@/lib/types";

type Filter = "all" | "published" | "hidden";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "همه نظرات" },
  { id: "published", label: "منتشرشده" },
  { id: "hidden", label: "پنهان‌شده" },
];

export function ReviewsManager() {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (current: Filter) => {
    setLoading(true);
    try {
      const data = await api.adminReviews(current === "all" ? undefined : current);
      setReviews(data);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "بارگذاری نظرات ناموفق بود", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  async function act(id: string, action: "approve" | "hide" | "delete") {
    if (action === "delete" && typeof window !== "undefined" && !window.confirm("این نظر برای همیشه حذف شود؟")) return;
    setBusy(id);
    try {
      if (action === "approve") {
        await api.adminApproveReview(id);
        toast("نظر منتشر شد", "success");
      } else if (action === "hide") {
        await api.adminHideReview(id);
        toast("نظر پنهان شد", "success");
      } else {
        await api.adminDeleteReview(id);
        toast("نظر حذف شد", "success");
      }
      await load(filter);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "عملیات ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <MessageSquare className="size-4 text-ice" aria-hidden />
            مدیریت نظرات کاربران
          </h2>
          <p className="mt-1.5 text-[13px] text-ink-muted">
            {faDigits(reviews.length)} نظر در این فیلتر. نظرات نامناسب را پنهان یا حذف کنید.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => load(filter)} loading={loading}>
          <RefreshCw className="size-3.5" aria-hidden />
          به‌روزرسانی
        </Button>
      </div>

      <div className="glass flex w-fit gap-1 rounded-[18px] p-1.5">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-[18px] px-4 py-2 text-[13px] transition-colors sm:min-h-9 ${
              filter === item.id ? "bg-ice/10 text-ice" : "text-ink-muted hover:bg-surface-soft hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass rounded-[18px] p-8 text-center text-sm text-ink-muted">در حال بارگذاری…</div>
      ) : reviews.length === 0 ? (
        <div className="glass rounded-[18px] p-8 text-center text-sm text-ink-muted">نظری در این فیلتر وجود ندارد.</div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <article key={review.id} className="glass rounded-[18px] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-ink">{review.user_name}</span>
                    <span className="text-xs text-ink-faint">روی {review.product_name}</span>
                    <StatusPill tone={review.status === "published" ? "mint" : "amber"}>
                      {review.status === "published" ? "منتشرشده" : "پنهان"}
                    </StatusPill>
                    {review.is_verified ? (
                      <span className="inline-flex items-center gap-1 text-xs text-mint">
                        <BadgeCheck className="size-3.5" aria-hidden />
                        خریدار تأییدشده
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <StarRating value={review.rating} size={13} />
                    <span className="text-xs text-ink-faint">{formatDateTime(review.created_at)}</span>
                  </div>
                  {review.title ? <p className="mt-2 text-sm font-medium text-ink">{review.title}</p> : null}
                  {review.body ? <p className="mt-1 whitespace-pre-line text-[13px] leading-7 text-ink-muted">{review.body}</p> : null}
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {review.status === "published" ? (
                    <Button size="sm" variant="secondary" onClick={() => act(review.id, "hide")} loading={busy === review.id}>
                      <EyeOff className="size-3.5" aria-hidden />
                      پنهان کردن
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => act(review.id, "approve")} loading={busy === review.id}>
                      <Check className="size-3.5" aria-hidden />
                      انتشار
                    </Button>
                  )}
                  <Button size="sm" variant="danger" onClick={() => act(review.id, "delete")} loading={busy === review.id}>
                    <Trash2 className="size-3.5" aria-hidden />
                    حذف
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
