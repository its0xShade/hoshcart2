import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, ChevronLeft, Clock, Eye, FolderOpen, Sparkles, User } from "lucide-react";

import { Markdown } from "@/components/blog/Markdown";
import { PostCard } from "@/components/blog/PostCard";
import { Button } from "@/components/ui/Button";
import { serverFetch } from "@/lib/api";
import { faDigits, formatDate } from "@/lib/format";
import { breadcrumbLd, jsonLd, siteUrl } from "@/lib/seo";
import type { Post, PostDetail } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await serverFetch<PostDetail>(`/blog/posts/${slug}`);
  if (!post) return { title: "مقاله پیدا نشد" };
  const title = post.seo_title || post.title;
  const description = post.seo_description || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      locale: "fa_IR",
      publishedTime: post.published_at ?? undefined,
      authors: [post.author_name],
      tags: post.tags,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const [post, related] = await Promise.all([
    serverFetch<PostDetail>(`/blog/posts/${slug}?track=1`),
    serverFetch<Post[]>(`/blog/posts/${slug}/related`),
  ]);
  if (!post) notFound();

  const relatedPosts = related ?? [];
  const crumbs = [
    { name: "خانه", path: "/" },
    { name: "وبلاگ", path: "/blog" },
    ...(post.category ? [{ name: post.category.name, path: `/blog/category/${post.category.slug}` }] : []),
    { name: post.title, path: `/blog/${post.slug}` },
  ];

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.seo_description || post.excerpt,
      inLanguage: "fa-IR",
      datePublished: post.published_at ?? undefined,
      dateModified: post.published_at ?? undefined,
      author: { "@type": "Organization", name: post.author_name || "هوش کارت" },
      publisher: { "@type": "Organization", name: "هوش کارت", url: siteUrl() },
      mainEntityOfPage: { "@type": "WebPage", "@id": `${siteUrl()}/blog/${post.slug}` },
      keywords: post.tags.join(", "),
    },
    breadcrumbLd(crumbs),
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 pt-28 pb-10 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="cursor-pointer transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/blog" className="cursor-pointer transition-colors hover:text-ink">
          وبلاگ
        </Link>
        {post.category ? (
          <>
            <ChevronLeft className="size-3.5" aria-hidden />
            <Link href={`/blog/category/${post.category.slug}`} className="cursor-pointer transition-colors hover:text-ink">
              {post.category.name}
            </Link>
          </>
        ) : null}
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="line-clamp-1 max-w-56 text-ink-muted">{post.title}</span>
      </nav>

      <article className="mt-6">
        <header className="glass relative overflow-hidden rounded-[28px] p-6 sm:p-8">
          <div
            className="pointer-events-none absolute -top-32 -left-24 size-80 rounded-full bg-ice/20 opacity-40 blur-3xl"
            aria-hidden
          />
          <div className="relative">
            {post.category ? (
              <Link
                href={`/blog/category/${post.category.slug}`}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ice/25 bg-ice/10 px-3 py-1.5 text-[11.5px] font-medium text-ice transition-colors hover:bg-ice/15"
              >
                <FolderOpen className="size-3.5" aria-hidden />
                {post.category.name}
              </Link>
            ) : null}

            <h1 className="mt-4 text-2xl font-bold leading-[1.6] tracking-tight text-balance sm:text-[34px] sm:leading-[1.5]">
              {post.title}
            </h1>
            {post.excerpt ? <p className="mt-4 text-[15px] leading-8 text-ink-muted">{post.excerpt}</p> : null}

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5 text-[12px] text-ink-faint">
              <span className="inline-flex items-center gap-1.5">
                <User className="size-3.5" aria-hidden />
                {post.author_name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" aria-hidden />
                {formatDate(post.published_at)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" aria-hidden />
                {faDigits(post.reading_minutes)} دقیقه مطالعه
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-3.5" aria-hidden />
                {faDigits(post.views)} بازدید
              </span>
            </div>
          </div>
        </header>

        <div className="glass mt-4 rounded-[28px] p-6 sm:p-8">
          <Markdown content={post.content_md} />

          {post.tags.length > 0 ? (
            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-line pt-6">
              <span className="text-[12px] text-ink-faint">برچسب‌ها:</span>
              {post.tags.map((tag) => (
                <span key={tag} className="rounded-lg border border-line bg-surface-soft px-2.5 py-1 text-[11.5px] text-ink-muted">
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </article>

      <section className="glass relative mt-6 overflow-hidden rounded-[28px] p-6 sm:p-8">
        <div className="pointer-events-none absolute -bottom-24 -right-16 size-72 rounded-full bg-mint/15 opacity-50 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <Sparkles className="size-4 text-ice" aria-hidden />
              اکانت هوش مصنوعی را همین امروز تحویل بگیرید
            </h2>
            <p className="mt-2 text-[13px] leading-7 text-ink-muted">
              تحویل آنی، دریافت خودکار کد ورود و گارانتی تعویض — پرداخت ریالی یا کریپتو.
            </p>
          </div>
          <Button href="/products" className="shrink-0">
            مشاهده محصولات
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      </section>

      {relatedPosts.length > 0 ? (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight text-ink">مقالات مرتبط</h2>
            <Link href="/blog" className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-ice hover:text-ice-strong">
              همه مقالات
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="mt-10">
        <Link
          href="/blog"
          className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowRight className="size-4" aria-hidden />
          بازگشت به وبلاگ
        </Link>
      </div>
    </div>
  );
}
