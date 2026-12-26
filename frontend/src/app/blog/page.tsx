import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Newspaper, Rss } from "lucide-react";

import { BlogListing } from "@/components/blog/BlogListing";
import { serverFetch } from "@/lib/api";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { PostCategory, PostList } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ category?: string; q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category, q } = await searchParams;
  const categories = (await serverFetch<PostCategory[]>("/blog/categories")) ?? [];
  const active = categories.find((item) => item.slug === category);
  const title = active ? `مقالات ${active.name}` : "وبلاگ";
  const description =
    active?.description || "راهنماها، مقایسه‌ها و تازه‌های دنیای هوش مصنوعی؛ هر چیزی که برای انتخاب و استفاده بهتر از اکانت‌های هوش مصنوعی لازم دارید.";
  return {
    title,
    description,
    alternates: { canonical: active ? `/blog?category=${active.slug}` : "/blog" },
    openGraph: { title: `${title} | هوش کارت`, description, type: "website", locale: "fa_IR" },
    ...(q ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const { category, q } = await searchParams;
  const search = new URLSearchParams();
  search.set("limit", "12");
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
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-10 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex items-center gap-1.5 text-[12px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="cursor-pointer transition-colors hover:text-ink">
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

      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-ice/25 bg-ice/10 px-3 py-1.5 text-[11.5px] font-medium text-ice">
            <Newspaper className="size-3.5" aria-hidden />
            وبلاگ هوش کارت
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            {active ? `مقالات ${active.name}` : "راهنماها و تازه‌های هوش مصنوعی"}
          </h1>
          <p className="mt-3 text-sm leading-8 text-ink-muted">
            {active?.description || "راهنمای خرید، مقایسه مدل‌ها، رفع خطا و اخبار ابزارهای هوش مصنوعی — به زبان ساده و کاربردی."}
          </p>
        </div>
        <a
          href="/blog/rss.xml"
          className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-[14px] border border-line bg-surface-soft px-4 py-2.5 text-[12.5px] text-ink-muted transition-colors hover:border-ice/30 hover:text-ink"
        >
          <Rss className="size-3.5 text-ice" aria-hidden />
          خوراک RSS
        </a>
      </header>

      <div className="mt-10">
        <BlogListing posts={posts} categories={cats} activeCategory={category} query={q} total={total} />
      </div>
    </div>
  );
}
