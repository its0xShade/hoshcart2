import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Clock, Eye } from "lucide-react";

import { BiDiText } from "@/components/ui/BiDi";
import { faDigits, formatDate } from "@/lib/format";
import type { Post } from "@/lib/types";

const LOCAL_COVERS = new Set([
  "best-ai-accounts-for-developers",
  "claude-pro-vs-chatgpt-plus",
  "fix-ai-account-login-and-otp-errors",
]);

export function PostCard({ post }: { post: Post }) {
  const coverSrc = post.cover_url || (LOCAL_COVERS.has(post.slug) ? `/blog/${post.slug}.jpg` : null);

  return (
    <article className="surface glass-hover group relative flex h-full flex-col overflow-hidden rounded-[28px]">
      <div className="relative h-44 overflow-hidden">
        {coverSrc ? (
          <Image
            src={coverSrc}
            alt={post.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="relative h-full w-full bg-[linear-gradient(135deg,#0071e3_0%,#2f6bff_45%,#5856d6_100%)]">
            <div
              className="pointer-events-none absolute -end-8 -top-10 size-40 rounded-full bg-white/20 blur-2xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute -bottom-12 -start-6 size-36 rounded-full bg-cyan-300/30 blur-2xl"
              aria-hidden
            />
            <span className="absolute bottom-4 start-5 font-display text-2xl font-extrabold text-white/90">
              {post.category?.name ?? "مقاله"}
            </span>
          </div>
        )}
        {post.category ? (
          <Link
            href={`/blog/category/${post.category.slug}`}
            className="glass-strong absolute top-3 start-3 z-10 inline-flex rounded-full px-3 py-1 text-xs font-semibold text-ink transition-colors hover:bg-[var(--card-bg)]"
          >
            {post.category.name}
          </Link>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3 text-xs text-ink-faint">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden />
            {faDigits(post.reading_minutes)} دقیقه مطالعه
          </span>
          <span>{formatDate(post.published_at)}</span>
        </div>

        <h3 className="mt-2.5 text-[length:var(--text-title)] font-bold leading-[1.55] text-ink">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            <BiDiText text={post.title} />
          </Link>
        </h3>

        <p className="mt-2 line-clamp-3 text-[15px] leading-8 text-ink-muted">{post.excerpt}</p>

        {post.tags.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((tag) => {
              const isLatin = /^[A-Za-z0-9]/.test(tag);
              return (
                <span key={tag} className="tag" dir={isLatin ? "ltr" : "rtl"}>
                  <bdi dir={isLatin ? "ltr" : "rtl"}>#{tag}</bdi>
                </span>
              );
            })}
          </div>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          {post.views >= 20 ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-faint">
              <Eye className="size-3.5" aria-hidden />
              {faDigits(post.views)} بازدید
            </span>
          ) : (
            <span />
          )}
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ice">
            مطالعه مقاله
            <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}
