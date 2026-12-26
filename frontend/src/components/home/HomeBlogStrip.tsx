import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PostCard } from "@/components/blog/PostCard";
import { Reveal } from "@/components/ui/Reveal";
import type { Post } from "@/lib/types";

export function HomeBlogStrip({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ice">مجله و راهنما</p>
          <h2 className="mt-2 text-[length:var(--text-section)] font-extrabold text-ink">تازه‌ترین مقالات هوش کارت</h2>
        </div>
        <Link
          href="/blog"
          className="glass press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink"
        >
          همه مقالات
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.slice(0, 3).map((post, idx) => (
          <Reveal key={post.id} delay={idx * 70}>
            <PostCard post={post} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
