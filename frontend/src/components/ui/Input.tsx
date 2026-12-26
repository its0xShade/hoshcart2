"use client";

import { forwardRef } from "react";
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

const fieldBase =
  "w-full rounded-[14px] border border-line bg-surface-soft px-4 text-sm text-ink placeholder:text-ink-faint transition-colors duration-200 focus:border-ice/50 focus:bg-surface-soft focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice";

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, className = "", id, ...rest },
  ref,
) {
  const inputId = id ?? rest.name;
  return (
    <div className="space-y-2">
      {label ? (
        <label htmlFor={inputId} className="block text-[13px] font-medium text-ink-muted">
          {label}
        </label>
      ) : null}
      <input ref={ref} id={inputId} className={`${fieldBase} h-12 ${error ? "border-rose/50" : ""} ${className}`} {...rest} />
      {error ? (
        <p className="text-xs text-rose" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string };

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, className = "", id, ...rest },
  ref,
) {
  const inputId = id ?? rest.name;
  return (
    <div className="space-y-2">
      {label ? (
        <label htmlFor={inputId} className="block text-[13px] font-medium text-ink-muted">
          {label}
        </label>
      ) : null}
      <textarea ref={ref} id={inputId} className={`${fieldBase} min-h-28 py-3 leading-7 ${error ? "border-rose/50" : ""} ${className}`} {...rest} />
      {error ? (
        <p className="text-xs text-rose" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
});
