"use client";

import { Check, Copy, Send, Share2 } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/ui/Toast";

export function ShareButtons({ title, slug }: { title: string; slug: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  function currentUrl() {
    if (typeof window !== "undefined") return window.location.href;
    return `/blog/${slug}`;
  }

  async function copyLink() {
    const url = currentUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("لینک مقاله کپی شد", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("کپی لینک انجام نشد", "error");
    }
  }

  function shareTelegram() {
    const url = encodeURIComponent(currentUrl());
    const text = encodeURIComponent(title);
    window.open(`https://t.me/share/url?url=${url}&text=${text}`, "_blank", "noopener,noreferrer");
  }

  function shareX() {
    const url = encodeURIComponent(currentUrl());
    const text = encodeURIComponent(title);
    window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-faint">
        <Share2 className="size-4" aria-hidden />
        اشتراک‌گذاری:
      </span>
      <button
        type="button"
        onClick={copyLink}
        className="glass press inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-ink"
      >
        {copied ? <Check className="size-3.5 text-mint" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
        {copied ? "کپی شد" : "کپی لینک"}
      </button>
      <button
        type="button"
        onClick={shareTelegram}
        className="glass press inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-ink"
      >
        <Send className="size-3.5 text-ice" aria-hidden />
        تلگرام
      </button>
      <button
        type="button"
        onClick={shareX}
        className="glass press inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-ink"
      >
        X / توییتر
      </button>
    </div>
  );
}
