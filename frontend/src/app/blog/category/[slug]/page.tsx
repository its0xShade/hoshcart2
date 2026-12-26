import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { BlogListing } from "@/components/blog/BlogListing";
import { serverFetch } from "@/lib/api";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { PostCategory, PostList } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await serverFetch<PostCategory>(`/blog/categories/${slug}`);
  if (!category) return { title: "دسته‌بندی پیدا نشد" };
  const title = `مقالات ${category.name}`;
  const description = category.description || `مقالات دسته ${category.name} در وبلاگ هوش کارت.`;
  return {
    title,
    description,
    alternates: { canonical: `/blog/category/${category.slug}` },
    openGraph: { title: `${title} | هوش کارت`, description, type: "website", locale: "fa_IR" },
  };
}

export default async function BlogCategoryPage({ params }: Props) {
  const { slug } = await params;
  const [category, list, categories] = await Promise.all([
    serverFetch<PostCategory>(`/blog/categories/${slug}`),
    serverFetch<PostList>(`/blog/posts?category=${slug}&limit=24`),
    serverFetch<PostCategory[]>("/blog/categories"),
  ]);
  if (!category) notFound();

  const posts = list?.items ?? [];
  const total = list?.total ?? 0;
  const cats = categories ?? [];

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `مقالات ${category.name}`,
      description: category.description,
      url: `${siteUrl()}/blog/category/${category.slug}`,
      inLanguage: "fa-IR",
    },
    breadcrumbLd([
      { name: "خانه", path: "/" },
      { name: "وبلاگ", path: "/blog" },
      { name: category.name, path: `/blog/category/${category.slug}` },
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
        <Link href="/blog" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          وبلاگ
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">{category.name}</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <p className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-muted">
          دسته‌بندی
        </p>
        <h1 className="mt-5 text-[length:var(--text-display-s)] font-extrabold leading-[1.3] text-ink">
          مقالات {category.name}
        </h1>
        {category.description ? (
          <p className="mt-4 text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">{category.description}</p>
        ) : null}
      </header>

      <div className="mt-10">
        <BlogListing posts={posts} categories={cats} activeCategory={category.slug} total={total} />
      </div>
    </div>
  );
}
