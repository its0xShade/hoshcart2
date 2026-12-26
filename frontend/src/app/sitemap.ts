import type { MetadataRoute } from "next";

import { serverFetch } from "@/lib/api";
import { siteUrl } from "@/lib/seo";
import type { CompareSummary, PostCategory, PostList, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  const [products, posts, categories, compares] = await Promise.all([
    serverFetch<Product[]>("/products"),
    serverFetch<PostList>("/blog/posts?limit=50"),
    serverFetch<PostCategory[]>("/blog/categories"),
    serverFetch<CompareSummary[]>("/compare"),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/finder`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: `${base}/deals`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${base}/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/prompts`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/guides`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/teams`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/status`, lastModified: now, changeFrequency: "hourly", priority: 0.6 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/warranty`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  const productRoutes: MetadataRoute.Sitemap = (products ?? []).map((product) => ({
    url: `${base}/products/${product.slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const buyRoutes: MetadataRoute.Sitemap = (products ?? []).map((product) => ({
    url: `${base}/buy/${product.slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const compareRoutes: MetadataRoute.Sitemap = (compares ?? []).map((item) => ({
    url: `${base}/compare/${item.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const postRoutes: MetadataRoute.Sitemap = (posts?.items ?? []).map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: post.published_at ? new Date(post.published_at) : now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = (categories ?? []).map((category) => ({
    url: `${base}/blog/category/${category.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...productRoutes, ...buyRoutes, ...compareRoutes, ...postRoutes, ...categoryRoutes];
}
