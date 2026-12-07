"use client";
// Shared basket state. The basket itself is a Medusa cart (id in an httpOnly cookie); this context only
// mirrors what the server returns. Every price comes from Medusa through the Server Actions.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition } from "react";
import {
  addToCartAction,
  getCartAction,
  setGiftAction,
  setQuantityAction,
} from "@/lib/actions/cart";
import { getAttribution } from "@/lib/attribution";
import { getConsent } from "@/lib/consent";
import type { CartResult, CartView } from "@/lib/cart-types";

type CartState = {
  cart: CartView | null;
  /** false until the first server read finishes, so pages can show a loading state instead of "empty". */
  ready: boolean;
  pending: boolean;
  error: string | null;
  count: number;
  addItems: (lines: { variantId: string; quantity: number }[], opts?: { isGift?: boolean }) => Promise<boolean>;
  setQuantity: (lineId: string, quantity: number) => void;
  removeLine: (lineId: string) => void;
  setGift: (isGift: boolean) => void;
  /** Forget the local copy after an order completes (the server already dropped the cart cookie). */
  clear: () => void;
  replace: (cart: CartView | null) => void;
};

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let live = true;
    getCartAction().then((res) => {
      if (!live) return;
      setCart(res.cart);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const apply = useCallback((res: CartResult) => {
    if (res.ok) {
      setCart(res.cart);
      setError(null);
    } else {
      setError(res.error);
    }
    return res.ok;
  }, []);

  const addItems = useCallback(
    async (lines: { variantId: string; quantity: number }[], opts?: { isGift?: boolean }) => {
      const res = await addToCartAction({
        lines,
        isGift: opts?.isGift,
        attribution: getAttribution(),
        adConsent: getConsent().advertising,
      });
      setReady(true);
      return apply(res);
    },
    [apply],
  );

  const setQuantity = useCallback(
    (lineId: string, quantity: number) => startTransition(async () => void apply(await setQuantityAction(lineId, quantity))),
    [apply],
  );
  const removeLine = useCallback((lineId: string) => setQuantity(lineId, 0), [setQuantity]);
  const setGift = useCallback(
    (isGift: boolean) => startTransition(async () => void apply(await setGiftAction(isGift))),
    [apply],
  );
  const clear = useCallback(() => setCart(null), []);

  const value = useMemo<CartState>(
    () => ({
      cart,
      ready,
      pending,
      error,
      count: cart?.count ?? 0,
      addItems,
      setQuantity,
      removeLine,
      setGift,
      clear,
      replace: setCart,
    }),
    [cart, ready, pending, error, addItems, setQuantity, removeLine, setGift, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
