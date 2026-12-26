import Link from "next/link";
import { ArrowLeft, Clock, Eye, FolderOpen } from "lucide-react";

import { faDigits, formatDate } from "@/lib/format";
import type { Post } from "@/lib/types";

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="glass glass-hover group flex h-full flex-col rounded-[24px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {post.category ? (
          <Link
            href={`/blog/category/${post.category.slug}`}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ice/25 bg-ice/10 px-2.5 py-1 text-[11px] font-medium leading-none text-ice transition-colors hover:bg-ice/15"
          >
            <FolderOpen className="size-3" aria-hidden />
            {post.category.name}
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-soft px-2.5 py-1 text-[11px] leading-none text-ink-muted">
            مقاله
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-faint">
          <Clock className="size-3.5" aria-hidden />
          {faDigits(post.reading_minutes)} دقیقه مطالعه
        </span>
      </div>

      <h3 className="mt-4 text-[17px] font-bold leading-8 tracking-tight text-ink">
        <Link href={`/blog/${post.slug}`} className="cursor-pointer transition-colors group-hover:text-ice">
          {post.title}
        </Link>
      </h3>

      <p className="mt-2.5 line-clamp-3 text-[13px] leading-7 text-ink-muted">{post.excerpt}</p>

      {post.tags.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {post.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-lg border border-line bg-surface-soft px-2 py-1 text-[10.5px] text-ink-muted">
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-faint">
          <span>{formatDate(post.published_at)}</span>
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3.5" aria-hidden />
            {faDigits(post.views)}
          </span>
        </div>
        <Link
          href={`/blog/${post.slug}`}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-ice transition-colors hover:text-ice-strong"
        >
          مطالعه مقاله
          <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}
