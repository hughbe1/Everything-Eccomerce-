"use client";
import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import { pounds, pushEcommerce } from "./analytics";
import type { OrderSummary } from "@/lib/payments/types";

function once(key: string): boolean {
  try {
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
  } catch {
    /* storage blocked: fall through and run */
  }
  return true;
}

/** Runs once per confirmed order: clears the basket and pushes the purchase event. */
export function ThankYouEffects({ order }: { order: OrderSummary }) {
  const { count, clear } = useCart();

  useEffect(() => {
    if (!once(`purchase-sent:${order.orderId}`)) return;
    pushEcommerce({
      event: "purchase",
      ecommerce: {
        transaction_id: order.orderId,
        currency: "GBP",
        value: pounds(order.subtotalPence),
        shipping: pounds(order.shippingPence),
        items: order.lines.map((l) => ({
          item_id: l.variantId ?? l.title,
          item_name: l.title,
          item_variant: l.variantTitle,
          price: pounds(l.amountPence / Math.max(1, l.quantity)),
          quantity: l.quantity,
        })),
      },
    });
  }, [order]);

  // The basket loads from storage after mount, so wait until it has items, then clear it once.
  useEffect(() => {
    if (count > 0 && once(`basket-cleared:${order.orderId}`)) clear();
  }, [count, clear, order.orderId]);

  return null;
}
