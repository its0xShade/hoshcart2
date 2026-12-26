"use client";

import { BadgeCheck, MessageSquarePlus, Star, Trash2, X } from "lucide-react";
import { useState } from "react";

import { StarRating } from "@/components/products/StarRating";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDate } from "@/lib/format";
import type { ProductReviews, User } from "@/lib/types";

export function ReviewsSection({ slug, user, initial }: { slug: string; user: User | null; initial: ProductReviews }) {
  const { toast } = useToast();
  const [data, setData] = useState<ProductReviews>(initial);
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState<number>(initial.my_review?.rating ?? 5);
  const [title, setTitle] = useState(initial.my_review?.title ?? "");
  const [body, setBody] = useState(initial.my_review?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { summary, items, my_review: myReview } = data;
  const maxCount = Math.max(1, ...Object.values(summary.distribution));

  async function refresh() {
    try {
      const fresh = await api.productReviews(slug);
      setData(fresh);
    } catch {
      /* keep current data */
    }
  }

  function openForm() {
    setRating(myReview?.rating ?? 5);
    setTitle(myReview?.title ?? "");
    setBody(myReview?.body ?? "");
    setFormOpen(true);
  }

  async function submit() {
    if (rating < 1 || rating > 5) {
      toast("لطفاً امتیاز خود را انتخاب کنید", "error");
      return;
    }
    setBusy(true);
    try {
      await api.submitReview(slug, { rating, title: title.trim(), body: body.trim() });
      toast(myReview ? "نظر شما به‌روزرسانی شد" : "نظر شما ثبت شد", "success");
      setFormOpen(false);
      await refresh();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "ثبت نظر ناموفق بود", "error");
    } finally {
      setBusy(false);
    }
  }

  async function removeMine() {
    setBusy(true);
    try {
      await api.deleteMyReview(slug);
      toast("نظر شما حذف شد", "success");
      setFormOpen(false);
      setConfirmDelete(false);
      setTitle("");
      setBody("");
      setRating(5);
      await refresh();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "حذف نظر ناموفق بود", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="reviews" className="mt-16 scroll-mt-28 border-t border-[var(--separator)] pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ice">تجربه خریداران</p>
          <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">نظرات کاربران</h2>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-8 text-ink-muted">
            تجربه واقعی خریداران هوش کارت را بخوانید و نظر خود را ثبت کنید.
          </p>
        </div>
        {user ? (
          <Button
            size="sm"
            variant={formOpen ? "ghost" : "primary"}
            onClick={() => (formOpen ? setFormOpen(false) : openForm())}
          >
            {formOpen ? (
              <>
                <X className="size-4" aria-hidden />
                بستن فرم
              </>
            ) : (
              <>
                <MessageSquarePlus className="size-4" aria-hidden />
                {myReview ? "ویرایش نظر شما" : "نوشتن نظر"}
              </>
            )}
          </Button>
        ) : (
          <Button href={`/login?next=/products/${slug}`} size="sm" variant="secondary">
            ورود برای ثبت نظر
          </Button>
        )}
      </div>

      {formOpen && user ? (
        <div className="surface mt-6 rounded-[28px] p-5 sm:p-6">
          <p className="text-[15px] font-semibold text-ink">امتیاز شما به این محصول</p>
          <div
            className="mt-2 flex items-center gap-1"
            role="radiogroup"
            aria-label="امتیاز"
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              setRating((prev) => Math.min(5, Math.max(1, prev + (event.key === "ArrowLeft" ? 1 : -1))));
            }}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${faDigits(star)} ستاره`}
                tabIndex={rating === star ? 0 : -1}
                onClick={() => setRating(star)}
                className="press grid size-11 place-items-center rounded-full transition-colors duration-150 hover:bg-[var(--surface-2)]"
              >
                <Star
                  className={`size-6 transition-colors duration-150 ${
                    star <= rating ? "fill-amber text-amber" : "text-ink-faint/50"
                  }`}
                  strokeWidth={1.8}
                  aria-hidden
                />
              </button>
            ))}
            <span className="tabular ms-2 text-sm text-ink-muted">{faDigits(rating)} از ۵</span>
          </div>

          <div className="mt-4 grid gap-4">
            <Input
              label="عنوان نظر (اختیاری)"
              name="review-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="مثلاً: تحویل سریع و بدون مشکل"
            />
            <Textarea
              label="متن نظر"
              name="review-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder="تجربه خود از خرید و استفاده این اکانت را بنویسید…"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button onClick={submit} loading={busy} size="sm">
              {myReview ? "ذخیره تغییرات" : "ثبت نظر"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
              انصراف
            </Button>
            {myReview ? (
              confirmDelete ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-rose/10 px-3 py-1.5 text-xs text-rose">
                  مطمئنی؟
                  <button type="button" onClick={removeMine} disabled={busy} className="font-bold underline">
                    حذف شود
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="font-medium text-ink-muted">
                    انصراف
                  </button>
                </span>
              ) : (
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4" aria-hidden />
                  حذف نظر من
                </Button>
              )
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
        <div className="glass h-fit rounded-[28px] p-6">
          <div className="flex items-end gap-4">
            <p className="tabular text-[length:var(--text-display-s)] font-extrabold leading-none text-ink">
              {summary.count > 0 ? faDigits(summary.average.toFixed(1)) : "—"}
            </p>
            <div className="pb-1">
              <StarRating value={summary.average} size={16} />
              <p className="mt-1 text-sm text-ink-muted">
                {summary.count > 0 ? `از ${faDigits(summary.count)} نظر کاربران` : "هنوز نظری ثبت نشده"}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.distribution[String(star)] ?? 0;
              const width = summary.count > 0 ? Math.round((count / maxCount) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-sm">
                  <span className="tabular w-14 shrink-0 text-ink-muted">{faDigits(star)} ستاره</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div className="h-full rounded-full bg-amber" style={{ width: `${width}%` }} />
                  </div>
                  <span className="tabular w-6 shrink-0 text-left text-ink-faint">{faDigits(count)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          {items.length === 0 ? (
            <div className="surface rounded-[28px] p-8">
              <p className="text-[15px] text-ink-muted">هنوز نظری برای این محصول ثبت نشده است.</p>
              {user ? (
                <button
                  type="button"
                  onClick={openForm}
                  className="mt-2 inline-flex h-11 items-center text-[15px] font-semibold text-ice"
                >
                  اولین نظر را شما بنویسید
                </button>
              ) : (
                <p className="mt-1 text-sm text-ink-faint">برای ثبت نظر ابتدا وارد حساب خود شوید.</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((review) => (
                <article key={review.id} className="surface rounded-[24px] p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-full bg-[linear-gradient(145deg,#3aa0ff,#5856d6)] text-sm font-bold text-white">
                        {review.user_name.slice(0, 1)}
                      </span>
                      <div>
                        <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
                          {review.user_name}
                          {myReview?.id === review.id ? (
                            <span className="rounded-full bg-ice/12 px-2 py-0.5 text-[11px] font-bold text-ice">
                              نظر شما
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-faint">{formatDate(review.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StarRating value={review.rating} size={14} />
                      {review.is_verified ? (
                        <span className="inline-flex items-center gap-1 text-xs text-mint">
                          <BadgeCheck className="size-3.5" aria-hidden />
                          خریدار تأییدشده
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {review.title ? <h3 className="mt-4 text-base font-bold text-ink">{review.title}</h3> : null}
                  {review.body ? (
                    <p className="mt-2 max-w-[65ch] whitespace-pre-line text-[15px] leading-8 text-ink-muted">
                      {review.body}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
