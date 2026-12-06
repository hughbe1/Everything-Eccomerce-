// Analytics events go to window.dataLayer only. No pixels or third-party tags are loaded here;
// a tag manager (behind the consent banner) decides later what, if anything, reads them.

type Item = { item_id: string; item_name: string; item_variant: string; price: number; quantity: number };
type EcommerceEvent = {
  event: "begin_checkout" | "purchase";
  ecommerce: { currency: "GBP"; value: number; items: Item[]; transaction_id?: string; shipping?: number };
};

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export const pounds = (pence: number) => Math.round(pence) / 100;

export function pushEcommerce(e: EcommerceEvent): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null }); // clear the previous ecommerce object
  window.dataLayer.push(e);
}
