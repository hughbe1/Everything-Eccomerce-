"use client";
import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import { pounds, track } from "@/lib/analytics";
import type { OrderView } from "@/lib/cart-server";

function once(key: string): boolean {
  try {
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
  } catch {
    /* storage blocked: fall through and run */
  }
  return true;
}

/**
 * Runs once per confirmed order: forgets the local basket copy and pushes `purchase` (event_id = Medusa order id,
 * which A10's server-side Conversions API uses too, so Meta/TikTok de-duplicate) and `dice_roll`.
 */
export function ThankYouEffects({ order, dice }: { order: OrderView; dice: { roll: number; won: boolean; preview: boolean } | null }) {
  const { clear } = useCart();

  useEffect(() => {
    clear();
    if (!once(`purchase-sent:${order.id}`)) return;
    track({
      event: "purchase",
      transaction_id: order.id,
      value: pounds(order.itemTotalPence),
      shipping: pounds(order.shippingPence),
      items: order.lines.map((l) => ({
        item_id: l.variantId ?? l.title,
        item_name: l.title,
        item_variant: l.variantTitle,
        price: pounds(l.totalPence / Math.max(1, l.quantity)),
        quantity: l.quantity,
      })),
    });
    if (dice) track({ event: "dice_roll", transaction_id: order.id, ...dice });
  }, [order, dice, clear]);

  return null;
}
