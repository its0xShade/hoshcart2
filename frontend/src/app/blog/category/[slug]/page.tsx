import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, FolderOpen } from "lucide-react";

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
    <div className="mx-auto max-w-6xl px-5 pt-28 pb-10 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex items-center gap-1.5 text-[12px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="cursor-pointer transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/blog" className="cursor-pointer transition-colors hover:text-ink">
          وبلاگ
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="text-ink-muted">{category.name}</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-ice/25 bg-ice/10 px-3 py-1.5 text-[11.5px] font-medium text-ice">
          <FolderOpen className="size-3.5" aria-hidden />
          دسته‌بندی
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">مقالات {category.name}</h1>
        {category.description ? <p className="mt-3 text-sm leading-8 text-ink-muted">{category.description}</p> : null}
      </header>

      <div className="mt-10">
        <BlogListing posts={posts} categories={cats} activeCategory={category.slug} total={total} />
      </div>
    </div>
  );
}
