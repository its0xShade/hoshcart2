import { serverFetch } from "@/lib/api";
import { siteUrl } from "@/lib/seo";
import type { PostList } from "@/lib/types";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const base = siteUrl();
  const list = await serverFetch<PostList>("/blog/posts?limit=30");
  const items = (list?.items ?? [])
    .map((post) => {
      const link = `${base}/blog/${post.slug}`;
      const parts = [
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
      ];
      if (post.published_at) parts.push(`      <pubDate>${new Date(post.published_at).toUTCString()}</pubDate>`);
      parts.push(`      <description>${escapeXml(post.excerpt)}</description>`);
      if (post.category) parts.push(`      <category>${escapeXml(post.category.name)}</category>`);
      return `    <item>\n${parts.join("\n")}\n    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>وبلاگ هوش کارت</title>
    <link>${base}/blog</link>
    <atom:link href="${base}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>راهنماها، مقایسه‌ها و تازه‌های دنیای هوش مصنوعی</description>
    <language>fa</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
