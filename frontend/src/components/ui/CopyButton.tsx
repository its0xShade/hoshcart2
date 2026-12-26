"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyButton({
  value,
  label = "کپی",
  className = "",
  iconOnly = false,
}: {
  value: string;
  label?: string;
  className?: string;
  iconOnly?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "کپی شد" : label}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-soft text-xs text-ink-muted transition-all duration-200 hover:border-ice/40 hover:text-ink active:scale-95 ${iconOnly ? "size-9" : "h-9 px-3"} ${className}`}
    >
      {copied ? <Check className="size-3.5 text-mint" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {iconOnly ? null : <span>{copied ? "کپی شد" : label}</span>}
    </button>
  );
}
