"use client";
// Analytics events go to window.dataLayer only (GA4 ecommerce shape). Nothing reads them unless the shopper
// consented: a tag manager (analytics) or the pixel bridge in components/Pixels.tsx (advertising).
// Every event carries an `event_id`; for `purchase` it is the Medusa order id, so the server-side
// Conversions API (A10) sends the same id and Meta/TikTok de-duplicate the two.

export type Item = { item_id: string; item_name: string; item_variant?: string; price: number; quantity: number };

export type TrackEvent =
  | { event: "view_item" | "add_to_cart" | "begin_checkout"; value: number; items: Item[] }
  | { event: "purchase"; transaction_id: string; value: number; shipping: number; items: Item[] }
  | { event: "dice_roll"; transaction_id: string; roll: number; won: boolean; preview: boolean };

export const pounds = (pence: number) => Math.round(pence) / 100;

export const TRACK_EVENT = "ef:track";

function eventId(e: TrackEvent): string {
  if (e.event === "purchase") return e.transaction_id;
  if (e.event === "dice_roll") return `dice_${e.transaction_id}`;
  return `${e.event}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function track(e: TrackEvent): void {
  if (typeof window === "undefined") return;
  const event_id = eventId(e);
  window.dataLayer = window.dataLayer || [];
  if (e.event === "dice_roll") {
    window.dataLayer.push({ event: e.event, event_id, transaction_id: e.transaction_id, roll: e.roll, won: e.won, preview: e.preview });
  } else {
    const { event, ...ecommerce } = e;
    window.dataLayer.push({ ecommerce: null }); // clear the previous ecommerce object
    window.dataLayer.push({ event, event_id, ecommerce: { currency: "GBP", ...ecommerce } });
  }
  window.dispatchEvent(new CustomEvent(TRACK_EVENT, { detail: { ...e, event_id } }));
}
