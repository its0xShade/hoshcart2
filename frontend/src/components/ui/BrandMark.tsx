import type { CSSProperties } from "react";

export function BrandMark({
  brand,
  accent,
  className = "",
  style,
}: {
  brand: string;
  accent: string;
  className?: string;
  style?: CSSProperties;
}) {
  const key = `${brand} ${accent}`.toLowerCase();

  if (key.includes("openai") || accent.toLowerCase() === "#10a37f") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path
          fill={accent}
          d="M22.28 9.82a5.98 5.98 0 0 0-.51-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5ZM3.6 18.3a4.47 4.47 0 0 1-.54-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.94 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.83 3.37-2.02 1.17a.08.08 0 0 1-.07 0l-4.63-2.67a4.5 4.5 0 0 1-1.87-6.25Zm16.6 3.86-5.84-3.37 2.01-1.16a.08.08 0 0 1 .07 0l4.63 2.67a4.49 4.49 0 0 1-.69 8.1v-5.68a.77.77 0 0 0-.38-.66Zm2.01-3.02-.14-.09-4.77-2.79a.78.78 0 0 0-.78 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.63-2.67a4.5 4.5 0 0 1 6.68 4.66Zm-12.64 2.14-2.02-1.16a.08.08 0 0 1-.04-.06V4.08a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.79.79 0 0 0-.39.68l-.01 6.73Zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z"
        />
      </svg>
    );
  }

  if (key.includes("anthropic") || accent.toLowerCase() === "#d97757") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path
          fill={accent}
          d="M13.83 4h-3.4L17.06 20h3.4L13.83 4ZM6.07 4 0 20h3.51l1.24-3.4h6.05L12.05 20h3.5L9.5 4H6.07Zm-1.2 9.9 1.88-5.12 1.86 5.13H4.87Zm10.1-9.9-4.5 16h3.4l4.5-16h-3.4Z"
        />
      </svg>
    );
  }

  if (key.includes("anysphere") || key.includes("cursor") || accent.toLowerCase() === "#7c3aed") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path fill={accent} d="M12 2 3.5 7v10L12 22l8.5-5V7L12 2Zm0 2.3 6.2 3.6v8.2L12 19.7 5.8 16.1V7.9L12 4.3Z" />
        <path fill={accent} d="M12 6.2 7.6 8.7v5L12 16.2l4.4-2.5v-5L12 6.2Zm0 2.3 2.4 1.4v2.8L12 14.1l-2.4-1.4V9.9L12 8.5Z" />
      </svg>
    );
  }

  if (key.includes("perplexity") || accent.toLowerCase() === "#22b8cf") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path
          fill={accent}
          d="M12 1.5 7 6v2H4v9h4.5v-2H6v-5h5v7H9v2.5h-3V22h3v-2.5h6V22h3v-2.5h-3V17h-2v-5h5v5h-2.5v2H20V8h-3V6l-5-4.5Zm0 2.8L15 7v1H9V7l3-2.7Z"
        />
      </svg>
    );
  }

  if (key.includes("google") || key.includes("gemini")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path
          fill={accent}
          d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z"
        />
      </svg>
    );
  }

  if (key.includes("github") || key.includes("copilot")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path
          fill={accent}
          d="M12 2C6.48 2 2 6.58 2 12.22c0 4.5 2.87 8.32 6.84 9.67.5.1.68-.22.68-.48v-1.7c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 6.96c.85 0 1.7.12 2.5.34 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9v2.82c0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.22C22 6.58 17.52 2 12 2Z"
        />
      </svg>
    );
  }

  if (key.includes("midjourney")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path
          stroke={accent}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 18.5c2.2-1 4.1-1 6 0s3.8 1 6 0 4.1-1 6 0M6 15c2.5-3.2 4.4-7.2 5.2-11 2.7 3 4.8 7 5.8 11M11.5 14c1.6-2.4 2.8-5.1 3.5-8"
        />
      </svg>
    );
  }

  if (key.includes("eleven")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <rect x="7" y="4" width="3.5" height="16" rx="1.75" fill={accent} />
        <rect x="13.5" y="4" width="3.5" height="16" rx="1.75" fill={accent} />
      </svg>
    );
  }

  if (key.includes("runway")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <path
          fill={accent}
          d="M5 4h8.5a4.5 4.5 0 0 1 1.7 8.67L19 20h-3.6l-3.4-6.7H8.2V20H5V4Zm3.2 3v3.5h5a1.75 1.75 0 0 0 0-3.5h-5Z"
        />
      </svg>
    );
  }

  if (key.includes("notion")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
        <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" stroke={accent} strokeWidth="1.9" />
        <path fill={accent} d="M8.5 16.5v-9h2.2l3.8 5.6V7.5H16v9h-2.1l-3.9-5.8v5.8H8.5Z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke={accent} strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.2" stroke={accent} strokeWidth="1.8" />
    </svg>
  );
}
