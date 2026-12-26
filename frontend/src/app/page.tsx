import { BrandMarquee } from "@/components/home/BrandMarquee";
import { CatalogSection } from "@/components/home/CatalogSection";
import { CtaBand } from "@/components/home/CtaBand";
import { Faq } from "@/components/home/Faq";
import { FeatureGrid } from "@/components/home/FeatureGrid";
import { FeatureVault } from "@/components/home/FeatureVault";
import { Hero } from "@/components/home/Hero";
import { HomeBlogStrip } from "@/components/home/HomeBlogStrip";
import { QuickCompareSection } from "@/components/home/QuickCompareSection";
import { UseCaseSection } from "@/components/home/UseCaseSection";
import { serverFetch } from "@/lib/api";
import { jsonLd, siteUrl } from "@/lib/seo";
import type { PostList, Product, Rate } from "@/lib/types";

export const revalidate = 60;

export default async function HomePage() {
  const [products, rate, posts] = await Promise.all([
    serverFetch<Product[]>("/products", { revalidate: 60 }),
    serverFetch<Rate>("/rates", { revalidate: 60 }),
    serverFetch<PostList>("/blog/posts?limit=3", { revalidate: 180 }),
  ]);
  const items = products ?? [];
  const latestPosts = posts?.items ?? [];

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "هوش کارت",
      url: siteUrl(),
      description: "فروشگاه اکانت‌های هوش مصنوعی با تحویل آنی و گارانتی تعویض.",
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "هوش کارت",
      url: siteUrl(),
      inLanguage: "fa-IR",
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <Hero products={items} rate={rate} />
      <BrandMarquee products={items} />
      <UseCaseSection />
      <CatalogSection products={items} rate={rate} />
      <QuickCompareSection />
      <FeatureVault />
      <FeatureGrid />
      <HomeBlogStrip posts={latestPosts} />
      <Faq />
      <CtaBand />
    </>
  );
}
