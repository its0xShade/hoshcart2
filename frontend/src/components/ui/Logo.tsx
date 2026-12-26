import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group inline-flex cursor-pointer items-center gap-2.5" aria-label="هوش کارت — صفحه اصلی">
      <span className="relative grid size-9 place-items-center rounded-[12px] border border-line-strong bg-gradient-to-b from-surface-soft to-surface-soft shadow-[0_8px_24px_-10px_rgba(56,189,248,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <defs>
            <linearGradient id="hc-logo" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E0F2FE" />
              <stop offset="0.55" stopColor="#7DD3FC" />
              <stop offset="1" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <path d="M12 2.6 20.2 7v10L12 21.4 3.8 17V7L12 2.6Z" stroke="url(#hc-logo)" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="10.6" r="2.4" stroke="url(#hc-logo)" strokeWidth="1.5" />
          <path d="M12 13v3.6" stroke="url(#hc-logo)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
      {compact ? null : (
        <span className="text-[17px] font-bold tracking-tight">
          <span className="text-ink">هوش</span>
          <span className="bg-gradient-to-l from-ice to-ice-strong bg-clip-text text-transparent">کارت</span>
        </span>
      )}
    </Link>
  );
}
