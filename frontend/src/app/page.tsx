import { BrandMarquee } from "@/components/home/BrandMarquee";
import { CtaBand } from "@/components/home/CtaBand";
import { Faq } from "@/components/home/Faq";
import { FeatureGrid } from "@/components/home/FeatureGrid";
import { FeatureVault } from "@/components/home/FeatureVault";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ProductShowcase } from "@/components/home/ProductShowcase";
import { serverFetch } from "@/lib/api";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = (await serverFetch<Product[]>("/products")) ?? [];
  return (
    <>
      <Hero />
      <BrandMarquee />
      <ProductShowcase products={products} />
      <HowItWorks />
      <FeatureVault />
      <FeatureGrid />
      <Faq />
      <CtaBand />
    </>
  );
}
