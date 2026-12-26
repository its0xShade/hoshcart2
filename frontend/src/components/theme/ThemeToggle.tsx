"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "hoosh-theme";

const options: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "حالت روشن", icon: Sun },
  { id: "dark", label: "حالت تیره", icon: Moon },
  { id: "system", label: "هماهنگ با سیستم", icon: Monitor },
];

function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const stored = (localStorage.getItem(STORAGE_KEY) as Theme | null) ?? "dark";
    setTheme(stored);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if ((localStorage.getItem(STORAGE_KEY) as Theme | null) === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  function choose(next: Theme) {
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable */
    }
    applyTheme(next);
  }

  return (
    <div
      role="group"
      aria-label="انتخاب تم"
      className={`inline-flex items-center gap-0.5 rounded-full border border-line bg-surface-soft p-0.5 ${className}`}
    >
      {options.map((option) => {
        const active = theme === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => choose(option.id)}
            aria-label={option.label}
            aria-pressed={active}
            title={option.label}
            className={`grid size-8 cursor-pointer place-items-center rounded-full transition-all duration-200 ${
              active ? "bg-ice/15 text-ice shadow-[inset_0_1px_0_var(--glass-highlight)]" : "text-ink-faint hover:text-ink"
            }`}
          >
            <option.icon className="size-3.5" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
