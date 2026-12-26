"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[14px] font-medium transition-all duration-200 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice active:scale-[0.98] whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-ice to-ice-strong text-on-ice shadow-[0_10px_30px_-12px_rgba(56,189,248,0.8),inset_0_1px_0_rgba(255,255,255,0.55)] hover:shadow-[0_16px_44px_-12px_rgba(56,189,248,0.95)] hover:brightness-105",
  secondary: "glass text-ink hover:border-ice/40 hover:bg-surface-soft",
  ghost: "text-ink-muted hover:text-ink hover:bg-surface-soft",
  danger: "bg-rose/15 text-rose border border-rose/30 hover:bg-rose/25",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-[15px]",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children: ReactNode;
  className?: string;
};

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = CommonProps & { href: string; target?: string; rel?: string };

export function Button(props: ButtonProps | LinkProps) {
  const { variant = "primary", size = "md", loading = false, children, className = "" } = props;
  const classes = `${base} ${variants[variant]} ${sizes[size]} ${className}`;

  if ("href" in props && props.href) {
    const { href, target, rel } = props;
    return (
      <Link href={href} target={target} rel={rel} className={classes}>
        {children}
      </Link>
    );
  }

  const { variant: _v, size: _s, loading: _l, children: _c, className: _cn, href: _h, ...rest } = props as ButtonProps;
  return (
    <button className={classes} disabled={rest.disabled || loading} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
