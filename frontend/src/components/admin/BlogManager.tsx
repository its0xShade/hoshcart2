"use client";

import { Eye, FolderPlus, Newspaper, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { faDigits, formatDateTime } from "@/lib/format";
import type { PostCategory, PostDetail, PostInput } from "@/lib/types";

type FormState = {
  title: string;
  slug: string;
  excerpt: string;
  content_md: string;
  category_id: string;
  tags: string;
  author_name: string;
  status: "draft" | "published";
  seo_title: string;
  seo_description: string;
};

const emptyForm: FormState = {
  title: "",
  slug: "",
  excerpt: "",
  content_md: "",
  category_id: "",
  tags: "",
  author_name: "تیم هوش کارت",
  status: "draft",
  seo_title: "",
  seo_description: "",
};

export function BlogManager() {
  const { toast } = useToast();
  const [posts, setPosts] = useState<PostDetail[]>([]);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const [catSlug, setCatSlug] = useState("");
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [p, c] = await Promise.allSettled([api.adminPosts(), api.adminCategories()]);
    if (p.status === "fulfilled") setPosts(p.value);
    if (c.status === "fulfilled") setCategories(c.value);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyForm, category_id: categories[0]?.id ?? "" });
    setFormOpen(true);
  }

  function openEdit(post: PostDetail) {
    setEditingId(post.id);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content_md: post.content_md,
      category_id: post.category?.id ?? "",
      tags: post.tags.join("، "),
      author_name: post.author_name,
      status: post.status === "published" ? "published" : "draft",
      seo_title: post.seo_title ?? "",
      seo_description: post.seo_description ?? "",
    });
    setFormOpen(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function savePost() {
    if (form.title.trim().length < 3) {
      toast("عنوان مقاله باید حداقل ۳ کاراکتر باشد", "error");
      return;
    }
    const payload: PostInput = {
      title: form.title.trim(),
      slug: form.slug.trim() || null,
      excerpt: form.excerpt.trim(),
      content_md: form.content_md,
      category_id: form.category_id || null,
      tags: form.tags
        .split(/[,،]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      author_name: form.author_name.trim() || "تیم هوش کارت",
      status: form.status,
      seo_title: form.seo_title.trim() || null,
      seo_description: form.seo_description.trim() || null,
    };
    setBusy("post");
    try {
      if (editingId) {
        await api.adminUpdatePost(editingId, payload);
        toast("مقاله ویرایش شد", "success");
      } else {
        await api.adminCreatePost(payload);
        toast("مقاله جدید ایجاد شد", "success");
      }
      closeForm();
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "ذخیره مقاله ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  async function deletePost(post: PostDetail) {
    if (typeof window !== "undefined" && !window.confirm(`مقاله «${post.title}» حذف شود؟`)) return;
    setBusy(post.id);
    try {
      await api.adminDeletePost(post.id);
      toast("مقاله حذف شد", "success");
      if (editingId === post.id) closeForm();
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "حذف مقاله ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  async function addCategory() {
    if (catSlug.trim().length < 2 || catName.trim().length < 2) {
      toast("اسلاگ و نام دسته‌بندی را کامل وارد کنید", "error");
      return;
    }
    setBusy("category");
    try {
      await api.adminCreateCategory({
        slug: catSlug.trim().toLowerCase(),
        name: catName.trim(),
        description: catDescription.trim(),
      });
      toast("دسته‌بندی اضافه شد", "success");
      setCatSlug("");
      setCatName("");
      setCatDescription("");
      await load();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "افزودن دسته‌بندی ناموفق بود", "error");
    } finally {
      setBusy(null);
    }
  }

  const selectClass =
    "h-12 w-full cursor-pointer rounded-[14px] border border-line bg-surface-2 px-3 text-sm text-ink focus:border-ice/50 focus:outline-none";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Newspaper className="size-4 text-ice" aria-hidden />
            مدیریت وبلاگ
          </h2>
          <p className="mt-1.5 text-[12px] text-ink-muted">
            {faDigits(posts.length)} مقاله و {faDigits(categories.length)} دسته‌بندی
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="size-3.5" aria-hidden />
          مقاله جدید
        </Button>
      </div>

      {formOpen ? (
        <div className="glass-strong rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-ink">{editingId ? "ویرایش مقاله" : "مقاله جدید"}</h3>
            <button
              type="button"
              onClick={closeForm}
              className="grid size-9 cursor-pointer place-items-center rounded-xl text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
              aria-label="بستن فرم"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="عنوان مقاله"
              name="post-title"
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="مثلاً: راهنمای خرید ChatGPT Plus"
            />
            <Input
              label="اسلاگ (اختیاری)"
              name="post-slug"
              value={form.slug}
              onChange={(e) => setField("slug", e.target.value)}
              placeholder="buy-chatgpt-plus"
              dir="ltr"
              hint="اگر خالی بماند از روی عنوان ساخته می‌شود."
            />
          </div>

          <div className="mt-4">
            <Textarea
              label="خلاصه مقاله"
              name="post-excerpt"
              value={form.excerpt}
              onChange={(e) => setField("excerpt", e.target.value)}
              rows={2}
              placeholder="خلاصه‌ای کوتاه که در کارت مقاله و نتایج جستجو نمایش داده می‌شود."
            />
          </div>

          <div className="mt-4">
            <Textarea
              label="متن مقاله (Markdown)"
              name="post-content"
              value={form.content_md}
              onChange={(e) => setField("content_md", e.target.value)}
              rows={12}
              className="font-mono text-[12.5px] leading-7"
              placeholder={"## عنوان بخش\n\nمتن پاراگراف با **تأکید** و [لینک](/products).\n\n- مورد اول\n- مورد دوم"}
            />
            <p className="mt-1.5 text-[11px] text-ink-faint">
              پشتیبانی از عنوان‌ها (## و ###)، لیست‌ها، نقل‌قول (&gt;)، جدول، کد و لینک.
            </p>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="post-category" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                دسته‌بندی
              </label>
              <select
                id="post-category"
                value={form.category_id}
                onChange={(e) => setField("category_id", e.target.value)}
                className={selectClass}
              >
                <option value="">بدون دسته‌بندی</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="post-status" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                وضعیت
              </label>
              <select
                id="post-status"
                value={form.status}
                onChange={(e) => setField("status", e.target.value as "draft" | "published")}
                className={selectClass}
              >
                <option value="draft">پیش‌نویس</option>
                <option value="published">منتشرشده</option>
              </select>
            </div>
            <Input
              label="برچسب‌ها (با ویرگول جدا کنید)"
              name="post-tags"
              value={form.tags}
              onChange={(e) => setField("tags", e.target.value)}
              placeholder="ChatGPT Plus، خرید اکانت"
            />
            <Input
              label="نویسنده"
              name="post-author"
              value={form.author_name}
              onChange={(e) => setField("author_name", e.target.value)}
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="عنوان سئو (اختیاری)"
              name="post-seo-title"
              value={form.seo_title}
              onChange={(e) => setField("seo_title", e.target.value)}
              placeholder="اگر خالی باشد از عنوان مقاله استفاده می‌شود."
            />
            <Input
              label="توضیح سئو (اختیاری)"
              name="post-seo-description"
              value={form.seo_description}
              onChange={(e) => setField("seo_description", e.target.value)}
              placeholder="اگر خالی باشد از خلاصه مقاله استفاده می‌شود."
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={savePost} loading={busy === "post"}>
              <Save className="size-3.5" aria-hidden />
              {editingId ? "ذخیره تغییرات" : "ایجاد مقاله"}
            </Button>
            <Button variant="ghost" onClick={closeForm}>
              انصراف
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_0.9fr]">
        <div className="glass overflow-hidden rounded-[24px]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-right text-[13px]">
              <thead className="border-b border-line text-[11px] text-ink-faint">
                <tr>
                  <th className="px-4 py-3 font-medium">عنوان</th>
                  <th className="px-4 py-3 font-medium">دسته‌بندی</th>
                  <th className="px-4 py-3 font-medium">وضعیت</th>
                  <th className="px-4 py-3 font-medium">بازدید</th>
                  <th className="px-4 py-3 font-medium">تاریخ</th>
                  <th className="px-4 py-3 font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {posts.map((post) => (
                  <tr key={post.id} className="transition-colors hover:bg-surface-soft">
                    <td className="max-w-56 px-4 py-3">
                      <p className="truncate font-medium text-ink" title={post.title}>
                        {post.title}
                      </p>
                      <p className="ltr-isolate mt-0.5 truncate text-left font-mono text-[10.5px] text-ink-faint" dir="ltr">
                        /blog/{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{post.category?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={post.status === "published" ? "mint" : "amber"}>
                        {post.status === "published" ? "منتشرشده" : "پیش‌نویس"}
                      </StatusPill>
                    </td>
                    <td className="tabular px-4 py-3 text-ink-muted">{faDigits(post.views)}</td>
                    <td className="px-4 py-3 text-ink-faint">{formatDateTime(post.published_at ?? undefined)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`/blog/${post.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
                          aria-label={`مشاهده ${post.title}`}
                          title="مشاهده"
                        >
                          <Eye className="size-3.5" aria-hidden />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEdit(post)}
                          className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-soft hover:text-ink"
                          aria-label={`ویرایش ${post.title}`}
                          title="ویرایش"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePost(post)}
                          disabled={busy === post.id}
                          className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-rose/10 hover:text-rose disabled:opacity-50"
                          aria-label={`حذف ${post.title}`}
                          title="حذف"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!loading && posts.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-ink-muted">هنوز مقاله‌ای ثبت نشده است.</p>
          ) : null}
          {loading ? <p className="px-4 py-8 text-center text-[13px] text-ink-muted">در حال بارگذاری…</p> : null}
        </div>

        <div className="glass rounded-[24px] p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <FolderPlus className="size-4 text-ice" aria-hidden />
            دسته‌بندی‌ها
          </h3>
          <div className="mt-4 space-y-2">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-soft px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] text-ink">{category.name}</p>
                  <p className="ltr-isolate text-left font-mono text-[10.5px] text-ink-faint" dir="ltr">
                    {category.slug}
                  </p>
                </div>
                <span className="tabular shrink-0 rounded-full border border-line px-2 py-0.5 text-[10.5px] text-ink-muted">
                  {faDigits(category.post_count ?? 0)} مقاله
                </span>
              </div>
            ))}
            {categories.length === 0 ? <p className="text-[12px] text-ink-muted">دسته‌بندی‌ای ثبت نشده است.</p> : null}
          </div>

          <div className="mt-5 space-y-3 border-t border-line pt-5">
            <p className="text-[12px] font-medium text-ink-muted">افزودن دسته‌بندی جدید</p>
            <Input
              label="نام"
              name="cat-name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="مثلاً: نکته‌های کاربردی"
            />
            <Input
              label="اسلاگ"
              name="cat-slug"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              placeholder="tips"
              dir="ltr"
            />
            <Input
              label="توضیح (اختیاری)"
              name="cat-description"
              value={catDescription}
              onChange={(e) => setCatDescription(e.target.value)}
              placeholder="توضیح کوتاه دسته‌بندی"
            />
            <Button size="sm" onClick={addCategory} loading={busy === "category"} className="w-full">
              <Plus className="size-3.5" aria-hidden />
              افزودن دسته‌بندی
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
