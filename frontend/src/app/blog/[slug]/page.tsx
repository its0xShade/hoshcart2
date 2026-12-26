import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Clock, Eye, User } from "lucide-react";

import { Markdown } from "@/components/blog/Markdown";
import { PostCard } from "@/components/blog/PostCard";
import { ReadingProgressBar } from "@/components/blog/ReadingProgressBar";
import { ShareButtons } from "@/components/blog/ShareButtons";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { BiDiText } from "@/components/ui/BiDi";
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

const LOCAL_COVERS = new Set([
  "best-ai-accounts-for-developers",
  "claude-pro-vs-chatgpt-plus",
  "fix-ai-account-login-and-otp-errors",
]);

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const [post, related] = await Promise.all([
    serverFetch<PostDetail>(`/blog/posts/${slug}?track=1`),
    serverFetch<Post[]>(`/blog/posts/${slug}/related`),
  ]);
  if (!post) notFound();

  const coverSrc = post.cover_url || (LOCAL_COVERS.has(post.slug) ? `/blog/${post.slug}.jpg` : null);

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
      dateModified: post.updated_at ?? post.published_at ?? undefined,
      author: { "@type": "Organization", name: post.author_name || "هوش کارت" },
      publisher: { "@type": "Organization", name: "هوش کارت", url: siteUrl() },
      mainEntityOfPage: { "@type": "WebPage", "@id": `${siteUrl()}/blog/${post.slug}` },
      keywords: post.tags.join(", "),
    },
    breadcrumbLd(crumbs),
  ];

  return (
    <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <ReadingProgressBar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-faint" aria-label="مسیر صفحه">
        <Link href="/" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/blog" className="inline-flex h-9 items-center transition-colors hover:text-ink">
          وبلاگ
        </Link>
        {post.category ? (
          <>
            <ChevronLeft className="size-3.5" aria-hidden />
            <Link
              href={`/blog/category/${post.category.slug}`}
              className="inline-flex h-9 items-center transition-colors hover:text-ink"
            >
              {post.category.name}
            </Link>
          </>
        ) : null}
      </nav>

      <article className="mt-8">
        <header>
          {post.category ? (
            <Link
              href={`/blog/category/${post.category.slug}`}
              className="inline-flex items-center rounded-full bg-ice/10 px-3 py-1.5 text-xs font-semibold text-ice"
            >
              {post.category.name}
            </Link>
          ) : null}

          <h1 className="mt-4 text-[length:var(--text-display-s)] font-extrabold leading-[1.35] text-ink">
            <BiDiText text={post.title} />
          </h1>
          {post.excerpt ? (
            <p className="mt-5 max-w-[62ch] text-[length:var(--text-lead)] leading-[1.9] text-ink-muted">
              {post.excerpt}
            </p>
          ) : null}

          <div className="glass mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-full px-5 py-3 text-[13px] text-ink-muted">
            <span className="inline-flex items-center gap-2">
              <User className="size-4 text-ice" aria-hidden />
              {post.author_name}
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="size-4 text-ice" aria-hidden />
              {formatDate(post.published_at)}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock className="size-4 text-ice" aria-hidden />
              {faDigits(post.reading_minutes)} دقیقه مطالعه
            </span>
            {post.views >= 20 ? (
              <span className="inline-flex items-center gap-2">
                <Eye className="size-4 text-ice" aria-hidden />
                {faDigits(post.views)} بازدید
              </span>
            ) : null}
          </div>
        </header>

        {coverSrc ? (
          <div className="glass rim relative mt-8 overflow-hidden rounded-[28px] p-1.5">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[22px]">
              <Image
                src={coverSrc}
                alt={post.title}
                fill
                priority
                sizes="(max-width: 1160px) 100vw, 1160px"
                className="object-cover"
              />
            </div>
          </div>
        ) : null}

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_260px] lg:items-start">
          <div className="min-w-0">
            <Markdown content={post.content_md} />

            {post.tags.length > 0 ? (
              <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-[var(--separator)] pt-6">
                <span className="text-sm text-ink-faint">برچسب‌ها:</span>
                {post.tags.map((tag) => (
                  <span key={tag} className="tag">
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-6 border-t border-[var(--separator)] pt-6">
              <ShareButtons title={post.title} slug={post.slug} />
            </div>
          </div>

          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <TableOfContents content={post.content_md} />
          </aside>
        </div>
      </article>

      <section className="glass-strong rim mt-14 rounded-[32px] p-7 sm:p-9">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">
              اکانت هوش مصنوعی را همین امروز تحویل بگیرید
            </h2>
            <p className="mt-3 max-w-[52ch] text-[15px] leading-8 text-ink-muted">
              تحویل آنی، دریافت خودکار کد ورود و گارانتی تعویض. پرداخت ریالی یا کریپتو.
            </p>
          </div>
          <Button href="/products" className="shrink-0">
            مشاهده محصولات
          </Button>
        </div>
      </section>

      {relatedPosts.length > 0 ? (
        <section className="mt-14">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-[length:var(--text-section)] font-extrabold text-ink">مقالات مرتبط</h2>
            <Link href="/blog" className="inline-flex h-11 items-center text-sm font-semibold text-ice">
              همه مقالات
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {relatedPosts.map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="mt-10">
        <Link
          href="/blog"
          className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <ChevronLeft className="size-4 rotate-180" aria-hidden />
          بازگشت به وبلاگ
        </Link>
      </div>
    </div>
  );
}
