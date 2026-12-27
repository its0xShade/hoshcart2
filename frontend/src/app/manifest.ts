import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "هوش کارت | اکانت هوش مصنوعی با تحویل آنی",
    short_name: "هوش کارت",
    description: "خرید آنی اکانت ChatGPT Plus، Claude Pro و Cursor Pro با تحویل لحظه‌ای و گارانتی تعویض.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f2f7",
    theme_color: "#0284c7",
    lang: "fa",
    dir: "rtl",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
