import Link from "next/link";

export function Logo({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      className={`group inline-flex items-center gap-2.5 ${className}`}
      aria-label="هوش کارت، صفحه اصلی"
    >
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-[linear-gradient(145deg,#3aa0ff_0%,#0071e3_45%,#5856d6_100%)] text-white shadow-[0_6px_16px_-6px_rgba(0,113,227,0.85),inset_0_1px_0_rgba(255,255,255,0.45)] transition-transform duration-300 group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
          <path
            d="M12 3.2c.5 3.9 2.1 5.5 6 6-3.9.5-5.5 2.1-6 6-.5-3.9-2.1-5.5-6-6 3.9-.5 5.5-2.1 6-6Z"
            fill="currentColor"
          />
          <circle cx="18.2" cy="17.4" r="1.7" fill="currentColor" opacity=".85" />
        </svg>
      </span>
      {compact ? null : (
        <span className="font-display text-[19px] font-extrabold leading-none text-ink">هوش‌کارت</span>
      )}
    </Link>
  );
}
