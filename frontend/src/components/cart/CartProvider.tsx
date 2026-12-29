"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartItem = {
  planId: string;
  productSlug: string;
  productName: string;
  brand: string;
  accent: string;
  planName: string;
  durationDays: number;
  unitPriceIrr: number;
  compareAtPriceIrr: number | null;
  maxStock: number;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotalIrr: number;
  hydrated: boolean;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  setQuantity: (planId: string, quantity: number) => void;
  removeItem: (planId: string) => void;
  clearCart: () => void;
  syncFromCatalog: (
    catalog: Array<{
      slug: string;
      name: string;
      brand: string;
      accent: string;
      plans: Array<{
        id: string;
        name: string;
        duration_days: number;
        price_irr: number;
        compare_at_price_irr: number | null;
        is_active: boolean;
        stock: number;
      }>;
    }>,
  ) => void;
};

const STORAGE_KEY = "hooshcard-cart-v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (i): i is CartItem =>
              i &&
              typeof i.planId === "string" &&
              typeof i.productSlug === "string" &&
              typeof i.unitPriceIrr === "number" &&
              typeof i.quantity === "number" &&
              i.quantity > 0,
          );
          setItems(valid);
        }
      }
    } catch {
      /* ignore corrupt storage */
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore quota errors */
    }
  }, [items, hydrated]);

  const addItem = useCallback((incoming: Omit<CartItem, "quantity">, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.planId === incoming.planId);
      const max = Math.max(1, incoming.maxStock);
      if (idx >= 0) {
        const next = [...prev];
        const current = next[idx];
        next[idx] = {
          ...current,
          ...incoming,
          quantity: Math.min(max, current.quantity + qty),
        };
        return next;
      }
      return [...prev, { ...incoming, quantity: Math.min(max, Math.max(1, qty)) }];
    });
  }, []);

  const setQuantity = useCallback((planId: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.planId !== planId)
        : prev.map((i) =>
            i.planId === planId
              ? { ...i, quantity: Math.min(Math.max(1, i.maxStock || 99), Math.max(1, quantity)) }
              : i,
          ),
    );
  }, []);

  const removeItem = useCallback((planId: string) => {
    setItems((prev) => prev.filter((i) => i.planId !== planId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncFromCatalog = useCallback<CartContextValue["syncFromCatalog"]>((catalog) => {
    setItems((prev) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((item) => {
        for (const product of catalog) {
          const plan = product.plans.find((p) => p.id === item.planId);
          if (plan) {
            const clampedQty = plan.stock > 0 ? Math.min(item.quantity, plan.stock) : item.quantity;
            if (
              item.productName !== product.name ||
              item.brand !== product.brand ||
              item.accent !== product.accent ||
              item.planName !== plan.name ||
              item.unitPriceIrr !== plan.price_irr ||
              item.compareAtPriceIrr !== plan.compare_at_price_irr ||
              item.maxStock !== plan.stock ||
              item.durationDays !== plan.duration_days ||
              item.quantity !== clampedQty
            ) {
              changed = true;
              return {
                ...item,
                productSlug: product.slug,
                productName: product.name,
                brand: product.brand,
                accent: product.accent,
                planName: plan.name,
                durationDays: plan.duration_days,
                unitPriceIrr: plan.price_irr,
                compareAtPriceIrr: plan.compare_at_price_irr,
                maxStock: plan.stock,
                quantity: clampedQty,
              };
            }
            return item;
          }
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotalIrr = items.reduce((sum, item) => sum + item.unitPriceIrr * item.quantity, 0);
    return { items, count, subtotalIrr, hydrated, addItem, setQuantity, removeItem, clearCart, syncFromCatalog };
  }, [items, hydrated, addItem, setQuantity, removeItem, clearCart, syncFromCatalog]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
