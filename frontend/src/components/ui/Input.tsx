"use client";

import { forwardRef, useId } from "react";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, startIcon, endIcon, className = "", id, style, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? rest.name ?? autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const hasStart = Boolean(startIcon);
  const hasEnd = Boolean(endIcon);
  const mergedStyle = {
    ...(hasStart ? { paddingInlineStart: 46 } : {}),
    ...(hasEnd ? { paddingInlineEnd: 46 } : {}),
    ...style,
  };
  return (
    <div className="space-y-2">
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink-muted">
          {label}
        </label>
      ) : null}
      <div className="relative">
        {startIcon ? (
          <span
            className="pointer-events-none absolute top-1/2 start-4 flex -translate-y-1/2 items-center text-ink-faint"
            aria-hidden
          >
            {startIcon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          className={`field ${className}`}
          style={mergedStyle}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          {...rest}
        />
        {endIcon ? (
          <span
            className="pointer-events-none absolute top-1/2 end-4 flex -translate-y-1/2 items-center text-ink-faint"
            aria-hidden
          >
            {endIcon}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-rose" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; hint?: string };

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, className = "", id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? rest.name ?? autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  return (
    <div className="space-y-2">
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink-muted">
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={inputId}
        className={`field ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="text-sm text-rose" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
