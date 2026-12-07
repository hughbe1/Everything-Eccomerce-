// Basket shapes shared by the server (lib/cart-server.ts) and the browser (lib/cart.tsx).
// Every amount here was calculated by Medusa; the browser only displays it. Integer pence.

export type CartLine = {
  id: string;
  variantId: string;
  productHandle: string;
  productTitle: string;
  variantTitle: string;
  quantity: number;
  unitPricePence: number;
  /** Before discounts (unit price × quantity). */
  subtotalPence: number;
  /** After automatic promotions, e.g. the £29 second pillowcase with a set (D-024). */
  totalPence: number;
  discountPence: number;
  /** Promotion codes applied to this line, e.g. ["SLEEP-ADDON-PILLOWCASE"]. */
  promotions: string[];
};

export type CartView = {
  id: string;
  lines: CartLine[];
  count: number;
  /** Items before discounts. */
  itemSubtotalPence: number;
  discountPence: number;
  /** Items after discounts: what the free-delivery threshold is measured against. */
  itemTotalPence: number;
  /** null until Medusa has a delivery method on the cart. */
  shippingPence: number | null;
  shippingMethod: string | null;
  totalPence: number;
  isGift: boolean;
  /** ISO country of the delivery address on the cart (gb until the shopper enters one). */
  countryCode: string;
};

/** First-touch marketing parameters captured on landing (D-028), saved to cart → order metadata. */
export type Attribution = Partial<
  Record<"utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "utm_term" | "fbclid" | "ttclid", string>
>;

export type CartResult = { ok: true; cart: CartView | null } | { ok: false; error: string; cart: CartView | null };
