import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

type Props = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  strong?: boolean;
  solid?: boolean;
  hover?: boolean;
  rim?: boolean;
  className?: string;
};

export function GlassCard({
  children,
  strong = false,
  solid = false,
  hover = false,
  rim = false,
  className = "",
  style,
  ...rest
}: Props) {
  const classes = [
    solid ? "surface" : strong ? "glass-strong" : "glass",
    hover ? "glass-hover" : "",
    rim ? "rim" : "",
    "rounded-[28px]",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const mergedStyle: CSSProperties = style ?? {};
  return (
    <div className={classes} style={mergedStyle} {...rest}>
      {children}
    </div>
  );
}
