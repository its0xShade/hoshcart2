import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

type Props = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  strong?: boolean;
  hover?: boolean;
  glow?: string;
  className?: string;
};

export function GlassCard({ children, strong = false, hover = false, glow, className = "", style, ...rest }: Props) {
  const classes = [strong ? "glass-strong" : "glass", hover ? "glass-hover" : "", "rounded-[24px]", className]
    .filter(Boolean)
    .join(" ");
  const mergedStyle: CSSProperties = glow
    ? { ...style, backgroundImage: `radial-gradient(120% 90% at 85% 0%, ${glow}1f 0%, transparent 55%), var(--glass-bg)` }
    : (style ?? {});
  return (
    <div className={classes} style={mergedStyle} {...rest}>
      {children}
    </div>
  );
}
