import Link from "next/link";
import { Search } from "lucide-react";

import { PostCard } from "@/components/blog/PostCard";
import { faDigits } from "@/lib/format";
import type { Post, PostCategory } from "@/lib/types";

type Props = {
  posts: Post[];
  categories: PostCategory[];
  activeCategory?: string;
  query?: string;
  total: number;
};

export function BlogListing({ posts, categories, activeCategory, query, total }: Props) {
  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav className="flex flex-wrap gap-2" aria-label="دسته‌بندی مقالات">
          <Link
            href="/blog"
            className={`cursor-pointer rounded-full border px-4 py-2 text-[12.5px] transition-colors ${
              !activeCategory
                ? "border-ice/30 bg-ice/10 text-ice"
                : "border-line bg-surface-soft text-ink-muted hover:border-ice/30 hover:text-ink"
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
                className={`cursor-pointer rounded-full border px-4 py-2 text-[12.5px] transition-colors ${
                  active
                    ? "border-ice/30 bg-ice/10 text-ice"
                    : "border-line bg-surface-soft text-ink-muted hover:border-ice/30 hover:text-ink"
                }`}
              >
                {category.name}
                {typeof category.post_count === "number" ? (
                  <span className="tabular ms-1.5 text-[10.5px] text-ink-faint">{faDigits(category.post_count)}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <form action="/blog" method="get" className="flex w-full items-center gap-2 lg:w-72" role="search">
          {activeCategory ? <input type="hidden" name="category" value={activeCategory} /> : null}
          <label htmlFor="blog-search" className="sr-only">
            جستجو در مقالات
          </label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input
              id="blog-search"
              name="q"
              type="search"
              defaultValue={query ?? ""}
              placeholder="جستجو در مقالات…"
              className="h-11 w-full rounded-[14px] border border-line bg-surface-soft pr-10 pl-3 text-[13px] text-ink placeholder:text-ink-faint transition-colors focus:border-ice/50 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 shrink-0 cursor-pointer rounded-[14px] border border-line bg-surface-soft px-4 text-[12.5px] text-ink-muted transition-colors hover:border-ice/30 hover:text-ink"
          >
            جستجو
          </button>
        </form>
      </div>

      <p className="mt-6 text-[12px] text-ink-faint">
        {faDigits(total)} مقاله{query ? ` برای «${query}»` : ""}
      </p>

      {posts.length === 0 ? (
        <div className="glass mt-4 rounded-[24px] p-10 text-center">
          <p className="text-sm text-ink-muted">مقاله‌ای با این مشخصات پیدا نشد.</p>
          <Link href="/blog" className="mt-3 inline-block cursor-pointer text-[13px] text-ice hover:text-ice-strong">
            مشاهده همه مقالات
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
