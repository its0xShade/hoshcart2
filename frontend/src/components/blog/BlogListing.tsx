import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Search } from "lucide-react";

import { PostCard } from "@/components/blog/PostCard";
import { BiDiText } from "@/components/ui/BiDi";
import { faDigits, formatDate } from "@/lib/format";
import type { Post, PostCategory } from "@/lib/types";

const LOCAL_COVERS = new Set([
  "best-ai-accounts-for-developers",
  "claude-pro-vs-chatgpt-plus",
  "fix-ai-account-login-and-otp-errors",
]);

type Props = {
  posts: Post[];
  categories: PostCategory[];
  activeCategory?: string;
  query?: string;
  total: number;
  page?: number;
  pageSize?: number;
};

function buildBlogHref(params: { category?: string; q?: string; page?: number }) {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();
  return qs ? `/blog?${qs}` : "/blog";
}

export function BlogListing({ posts, categories, activeCategory, query, total, page = 1, pageSize = 12 }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (num) => num === 1 || num === totalPages || Math.abs(num - currentPage) <= 1,
  );

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav className="flex flex-wrap gap-2" aria-label="دسته‌بندی مقالات">
          <Link
            href="/blog"
            aria-current={!activeCategory ? "page" : undefined}
            className={`press inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-all duration-200 ${
              !activeCategory
                ? "bg-[var(--accent)] text-white shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                : "glass text-ink-muted hover:text-ink"
            }`}
          >
            همه مقالات
          </Link>
          {categories.map((category) => {
            const active = activeCategory === category.slug;
            return (
              <Link
                key={category.id}
                href={`/blog?category=${category.slug}`}
                aria-current={active ? "page" : undefined}
                className={`press inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-[var(--accent)] text-white shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                    : "glass text-ink-muted hover:text-ink"
                }`}
              >
                {category.name}
                {typeof category.post_count === "number" ? (
                  <span className="tabular ms-2 text-xs opacity-75">{faDigits(category.post_count)}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <form action="/blog" method="get" className="flex w-full items-center gap-2 lg:w-96" role="search">
          {activeCategory ? <input type="hidden" name="category" value={activeCategory} /> : null}
          <label htmlFor="blog-search" className="sr-only">
            جستجو در مقالات
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-faint"
              aria-hidden
            />
            <input
              id="blog-search"
              name="q"
              type="search"
              defaultValue={query ?? ""}
              placeholder="جستجو در مقالات…"
              className="field"
              style={{ paddingInlineStart: 44 }}
            />
          </div>
          <button
            type="submit"
            className="press h-12 shrink-0 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white"
          >
            جستجو
          </button>
        </form>
      </div>

      <p className="mt-8 text-sm text-ink-faint" aria-live="polite">
        {faDigits(total)} مقاله{query ? ` برای «${query}»` : ""}
      </p>

      {posts.length === 0 ? (
        <div className="surface mt-4 rounded-[28px] p-10 text-center">
          <p className="text-[15px] text-ink-muted">مقاله‌ای با این مشخصات پیدا نشد.</p>
          <Link href="/blog" className="mt-2 inline-flex h-11 items-center text-sm font-semibold text-ice">
            مشاهده همه مقالات
          </Link>
        </div>
      ) : (
        <>
          {currentPage === 1 && !activeCategory && !query && posts.length > 0 ? (() => {
            const featured = posts[0];
            const rest = posts.slice(1);
            const coverSrc =
              featured.cover_url || (LOCAL_COVERS.has(featured.slug) ? `/blog/${featured.slug}.jpg` : null);
            return (
              <>
                <article className="glass-strong rim group relative mt-6 grid overflow-hidden rounded-[32px] md:grid-cols-[1.15fr_0.85fr]">
                  <div className="relative min-h-60 overflow-hidden">
                    {coverSrc ? (
                      <Image
                        src={coverSrc}
                        alt={featured.title}
                        fill
                        priority
                        sizes="(max-width: 768px) 100vw, 60vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full bg-[linear-gradient(135deg,#0071e3_0%,#2f6bff_45%,#5856d6_100%)]" />
                    )}
                    <span className="glass-strong absolute top-4 start-4 rounded-full px-3 py-1 text-xs font-bold text-ink">
                      مقاله ویژه
                    </span>
                  </div>
                  <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
                    <div className="flex items-center gap-3 text-xs text-ink-faint">
                      {featured.category ? (
                        <span className="font-semibold text-ice">{featured.category.name}</span>
                      ) : null}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" aria-hidden />
                        {faDigits(featured.reading_minutes)} دقیقه
                      </span>
                      <span>{formatDate(featured.published_at)}</span>
                    </div>
                    <h2 className="mt-3 text-2xl font-extrabold leading-[1.4] text-ink sm:text-[1.75rem]">
                      <Link href={`/blog/${featured.slug}`} className="after:absolute after:inset-0">
                        <BiDiText text={featured.title} />
                      </Link>
                    </h2>
                    <p className="mt-3 line-clamp-3 text-[15px] leading-8 text-ink-muted">{featured.excerpt}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-ice">
                      مطالعه کامل مقاله
                      <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden />
                    </span>
                  </div>
                </article>

                {rest.length > 0 ? (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {rest.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </div>
                ) : null}
              </>
            );
          })() : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <nav
              aria-label="صفحه‌بندی مقالات"
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              {currentPage > 1 ? (
                <Link
                  href={buildBlogHref({ category: activeCategory, q: query, page: currentPage - 1 })}
                  className="glass press inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-ink"
                >
                  <ChevronRight className="size-4" aria-hidden />
                  قبلی
                </Link>
              ) : (
                <span className="glass inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-ink-faint opacity-50">
                  <ChevronRight className="size-4" aria-hidden />
                  قبلی
                </span>
              )}

              {pageNumbers.map((num, idx) => {
                const prev = pageNumbers[idx - 1];
                const showEllipsis = prev && num - prev > 1;
                const active = num === currentPage;
                return (
                  <span key={num} className="inline-flex items-center gap-2">
                    {showEllipsis ? <span className="px-1 text-ink-faint">…</span> : null}
                    <Link
                      href={buildBlogHref({ category: activeCategory, q: query, page: num })}
                      aria-current={active ? "page" : undefined}
                      className={`tabular press grid size-11 place-items-center rounded-full text-sm font-semibold transition-all ${
                        active
                          ? "bg-[var(--accent)] text-white shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--accent)_70%,transparent)]"
                          : "glass text-ink-muted hover:text-ink"
                      }`}
                    >
                      {faDigits(num)}
                    </Link>
                  </span>
                );
              })}

              {currentPage < totalPages ? (
                <Link
                  href={buildBlogHref({ category: activeCategory, q: query, page: currentPage + 1 })}
                  className="glass press inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-ink"
                >
                  بعدی
                  <ChevronLeft className="size-4" aria-hidden />
                </Link>
              ) : (
                <span className="glass inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-ink-faint opacity-50">
                  بعدی
                  <ChevronLeft className="size-4" aria-hidden />
                </span>
              )}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
