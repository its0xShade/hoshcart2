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
      className={`press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-surface-2 text-sm font-medium text-ink-muted transition-colors hover:bg-[var(--fill)] hover:text-ink ${
        iconOnly ? "size-11" : "h-11 px-4"
      } ${className}`}
    >
      {copied ? <Check className="size-4 text-mint" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {iconOnly ? null : <span>{copied ? "کپی شد" : label}</span>}
    </button>
  );
}
