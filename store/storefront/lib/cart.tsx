"use client";
// Shared basket state. Client-side only until Medusa carts exist (agent A1).
// Lines store variantId + quantity; prices are always re-read from the catalog, never trusted from storage.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getVariant, type Product, type Variant } from "@/lib/catalog";
import { shippingFor } from "@/lib/shipping";

export type CartLine = { variantId: string; quantity: number; isGift?: boolean };
export type ResolvedLine = CartLine & { product: Product; variant: Variant; lineTotalPence: number };

type CartState = {
  lines: ResolvedLine[];
  count: number;
  subtotalPence: number;
  shippingPence: number;
  totalPence: number;
  addItem: (variantId: string, quantity?: number, opts?: { isGift?: boolean }) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "storefront.cart.v1";
const CartContext = createContext<CartState | null>(null);

function load(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => getVariant(l?.variantId)) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [raw, setRaw] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Read storage after mount so server and client markup match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRaw(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
    } catch {
      /* storage unavailable: basket lasts for this tab only */
    }
  }, [raw, ready]);

  const addItem = useCallback((variantId: string, quantity = 1, opts?: { isGift?: boolean }) => {
    if (!getVariant(variantId)) return;
    setRaw((prev) => {
      const existing = prev.find((l) => l.variantId === variantId);
      if (existing) {
        return prev.map((l) =>
          l.variantId === variantId
            ? { ...l, quantity: l.quantity + quantity, isGift: opts?.isGift ?? l.isGift }
            : l,
        );
      }
      return [...prev, { variantId, quantity, isGift: opts?.isGift }];
    });
  }, []);

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setRaw((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.variantId !== variantId)
        : prev.map((l) => (l.variantId === variantId ? { ...l, quantity } : l)),
    );
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setRaw((prev) => prev.filter((l) => l.variantId !== variantId));
  }, []);

  const clear = useCallback(() => setRaw([]), []);

  const value = useMemo<CartState>(() => {
    const lines = raw.flatMap((l) => {
      const found = getVariant(l.variantId);
      return found
        ? [{ ...l, ...found, lineTotalPence: found.variant.pricePence * l.quantity }]
        : [];
    });
    const subtotalPence = lines.reduce((s, l) => s + l.lineTotalPence, 0);
    const shippingPence = shippingFor(subtotalPence);
    return {
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotalPence,
      shippingPence,
      totalPence: subtotalPence + shippingPence,
      addItem,
      setQuantity,
      removeItem,
      clear,
    };
  }, [raw, addItem, setQuantity, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
