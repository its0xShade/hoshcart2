import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Rss } from "lucide-react";

import { BlogListing } from "@/components/blog/BlogListing";
import { serverFetch } from "@/lib/api";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { PostCategory, PostList } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ category?: string; q?: string; page?: string }> };

const PAGE_SIZE = 12;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category, q } = await searchParams;
  const categories = (await serverFetch<PostCategory[]>("/blog/categories")) ?? [];
  const active = categories.find((item) => item.slug === category);
  const title = active ? `مقالات ${active.name}` : "وبلاگ";
  const description =
    active?.description ||
    "راهنماها، مقایسه‌ها و تازه‌های دنیای هوش مصنوعی؛ هر چیزی که برای انتخاب و استفاده بهتر از اکانت‌های هوش مصنوعی لازم دارید.";
  return {
    title,
    description,
    alternates: { canonical: active ? `/blog?category=${active.slug}` : "/blog" },
    openGraph: { title: `${title} | هوش کارت`, description, type: "website", locale: "fa_IR" },
    ...(q ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const { category, q, page: pageRaw } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageRaw ?? "1", 10) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const search = new URLSearchParams();
  search.set("limit", String(PAGE_SIZE));
  if (offset > 0) search.set("offset", String(offset));
  if (category) search.set("category", category);
  if (q) search.set("q", q);

  const [list, categories] = await Promise.all([
    serverFetch<PostList>(`/blog/posts?${search.toString()}`),
    serverFetch<PostCategory[]>("/blog/categories"),
  ]);
  const posts = list?.items ?? [];
  const total = list?.total ?? 0;
  const cats = categories ?? [];
  const active = cats.find((item) => item.slug === category);

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: "وبلاگ هوش کارت",
      url: `${siteUrl()}/blog`,
      inLanguage: "fa-IR",
      publisher: { "@type": "Organization", name: "هوش کارت", url: siteUrl() },
    },
    breadcrumbLd([
      { name: "خانه", path: "/" },
      { name: "وبلاگ", path: "/blog" },
    ]),
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">وبلاگ</span>
        {active ? (
          <>
            <ChevronLeft className="size-3.5" aria-hidden />
            <span className="text-ink-muted">{active.name}</span>
          </>
        ) : null}
      </nav>

      <header className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
            وبلاگ هوش کارت
          </p>
          <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.3] text-ink">
            {active ? `مقالات ${active.name}` : "راهنماها و تازه‌های هوش مصنوعی"}
          </h1>
          <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
            {active?.description ||
              "راهنمای خرید، مقایسه مدل‌ها، رفع خطا و اخبار ابزارهای هوش مصنوعی، به زبان ساده و کاربردی."}
          </p>
        </div>
        <a
          href="/blog/rss.xml"
          className="glass press inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <Rss className="size-4 text-ice" aria-hidden />
          خوراک RSS
        </a>
      </header>

      <div className="mt-10">
        <BlogListing
          posts={posts}
          categories={cats}
          activeCategory={category}
          query={q}
          total={total}
          page={page}
          pageSize={PAGE_SIZE}
        />
      </div>
    </div>
  );
}
