import { ImageResponse } from "next/og";

import { serverFetch } from "@/lib/api";
import type { Product } from "@/lib/types";

export const alt = "HooshCard AI Account";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ProductOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await serverFetch<Product>(`/products/${slug}`, { revalidate: 300 });
  const title = product?.name ?? slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const brand = product?.brand ?? "HooshCard";
  const accent = product?.accent ?? "#0071E3";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #070a14 0%, #10172b 58%, #070a14 100%)",
          color: "#ffffff",
          position: "relative",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 560,
            height: 560,
            borderRadius: "999px",
            background: `radial-gradient(circle, ${accent}66 0%, transparent 70%)`,
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "56px 72px",
            borderRadius: 42,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.18)",
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "#e2e8f0",
              marginBottom: 16,
              padding: "8px 20px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.1)",
              display: "flex",
            }}
          >
            {brand} · HooshCard
          </div>
          <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: "-0.03em", display: "flex" }}>{title}</div>
          <div style={{ fontSize: 28, color: "rgba(226,232,240,0.78)", marginTop: 20, display: "flex" }}>
            Instant Delivery · Live OTP Vault · Warranty
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
