"use client";

import { CheckCircle2, Info, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type Tone = "success" | "error" | "info";
type ToastItem = { id: number; message: string; tone: Tone };

const ToastContext = createContext<{ toast: (message: string, tone?: Tone) => void }>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const icons: Record<Tone, ReactNode> = {
  success: <CheckCircle2 className="size-4 shrink-0 text-mint" aria-hidden />,
  error: <XCircle className="size-4 shrink-0 text-rose" aria-hidden />,
  info: <Info className="size-4 shrink-0 text-ice" aria-hidden />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, tone: Tone = "info") => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((item) => item.id !== id)), 3800);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-4 z-[700] flex flex-col items-center gap-2 px-4 sm:top-auto sm:bottom-8"
        aria-live="polite"
        role="status"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="sheet-up glass-strong pointer-events-auto flex max-w-[92vw] items-center gap-2.5 rounded-full px-4 py-3 text-sm font-medium text-ink"
          >
            {icons[item.tone]}
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
