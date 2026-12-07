// Medusa cart, payment session and order helpers. Server only.
// The cart id lives in an httpOnly cookie (strictly necessary, so it needs no consent). Medusa calculates
// every price, promotion (e.g. the £29 second pillowcase) and delivery charge; nothing priced here.
import "server-only";
import { cookies } from "next/headers";
import { getRegion } from "@/lib/catalog";
import { medusa, MedusaError, toPence } from "@/lib/medusa";
import type { Attribution, CartLine, CartView } from "@/lib/cart-types";

export const CART_COOKIE = "ef_cart";
export const ORDERS_COOKIE = "ef_orders";
export const CART_COOKIE_DAYS = 30;
export const MAX_QUANTITY_PER_LINE = 10;
export const MAX_LINES = 20;

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

// ---- Medusa shapes (only the fields we read) ----
type MedusaLine = {
  id: string;
  variant_id: string | null;
  product_handle: string | null;
  product_title: string | null;
  title: string;
  variant_title: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number | null;
  total: number | null;
  discount_total: number | null;
  adjustments?: { code: string | null; amount: number }[] | null;
};
export type MedusaAddress = {
  first_name: string | null;
  last_name: string | null;
  address_1: string | null;
  address_2: string | null;
  city: string | null;
  postal_code: string | null;
  country_code: string | null;
};
type MedusaCart = {
  id: string;
  completed_at: string | null;
  email: string | null;
  metadata: Record<string, unknown> | null;
  item_subtotal: number;
  item_total: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  items: MedusaLine[] | null;
  shipping_methods: { id: string; name: string; amount: number; shipping_option_id: string }[] | null;
  shipping_address: MedusaAddress | null;
  payment_collection?: { id: string } | null;
};

const CART_FIELDS = [
  "id",
  "completed_at",
  "email",
  "metadata",
  "item_subtotal",
  "item_total",
  "discount_total",
  "shipping_total",
  "total",
  "*items",
  "+items.subtotal",
  "+items.total",
  "+items.discount_total",
  "*items.adjustments",
  "*shipping_methods",
  "*shipping_address",
  "*payment_collection",
].join(",");

function toLine(l: MedusaLine): CartLine {
  return {
    id: l.id,
    variantId: l.variant_id ?? "",
    productHandle: l.product_handle ?? "",
    productTitle: l.product_title ?? l.title,
    variantTitle: l.variant_title ?? "",
    quantity: l.quantity,
    unitPricePence: toPence(l.unit_price),
    subtotalPence: toPence(l.subtotal ?? l.unit_price * l.quantity),
    totalPence: toPence(l.total ?? l.unit_price * l.quantity),
    discountPence: toPence(l.discount_total),
    promotions: [...new Set((l.adjustments ?? []).map((a) => a.code).filter((c): c is string => Boolean(c)))],
  };
}

export function toCartView(c: MedusaCart): CartView {
  const lines = (c.items ?? []).map(toLine).sort((a, b) => a.productTitle.localeCompare(b.productTitle) || a.id.localeCompare(b.id));
  const method = c.shipping_methods?.[0];
  return {
    id: c.id,
    lines,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    itemSubtotalPence: toPence(c.item_subtotal),
    discountPence: toPence(c.discount_total),
    itemTotalPence: toPence(c.item_total),
    shippingPence: method ? toPence(c.shipping_total) : null,
    shippingMethod: method?.name ?? null,
    totalPence: toPence(c.total),
    isGift: c.metadata?.gift === true,
    countryCode: c.shipping_address?.country_code ?? "gb",
  };
}

async function fetchCart(id: string): Promise<MedusaCart | null> {
  try {
    const { cart } = await medusa<{ cart: MedusaCart }>(`/store/carts/${encodeURIComponent(id)}`, {
      query: { fields: CART_FIELDS },
    });
    return cart.completed_at ? null : cart;
  } catch (e) {
    if (e instanceof MedusaError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

async function cartIdFromCookie(): Promise<string | undefined> {
  const v = (await cookies()).get(CART_COOKIE)?.value;
  return v && /^cart_[A-Za-z0-9]+$/.test(v) ? v : undefined;
}

/** Current open cart, or null. Safe to call from Server Components (never writes cookies). */
export async function readCart(): Promise<MedusaCart | null> {
  const id = await cartIdFromCookie();
  return id ? fetchCart(id) : null;
}

/** Channel for A5's reporting: Meta-driven sessions are tagged `meta`, everything else on our site is `web` (D-028). */
export function channelFor(a: Attribution): "meta" | "web" {
  const src = (a.utm_source ?? "").toLowerCase();
  if (a.fbclid || ["facebook", "instagram", "meta", "fb", "ig"].includes(src)) return "meta";
  return "web";
}

export function attributionMetadata(a: Attribution | undefined): Record<string, string> {
  if (!a) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(a)) if (typeof v === "string" && v) out[k] = v.slice(0, 200);
  if (Object.keys(out).length === 0) return {};
  out.channel = channelFor(a);
  out.attributed_at = new Date().toISOString();
  return out;
}

/** Open cart, creating one (and setting the cookie) when needed. Server Actions / Route Handlers only. */
export async function ensureCart(ctx: { attribution?: Attribution; adConsent?: boolean }): Promise<MedusaCart> {
  const existing = await readCart();
  if (existing) {
    const attr = attributionMetadata(ctx.attribution);
    if (Object.keys(attr).length > 0 && !existing.metadata?.utm_source && !existing.metadata?.fbclid) {
      return updateCartMetadata(existing, attr);
    }
    return existing;
  }
  const region = await getRegion();
  const { cart } = await medusa<{ cart: MedusaCart }>("/store/carts", {
    method: "POST",
    body: {
      region_id: region.id,
      // A provisional UK address lets Medusa price delivery in the basket, before the shopper types theirs.
      shipping_address: { country_code: "gb" },
      metadata: {
        channel: "web",
        ...attributionMetadata(ctx.attribution),
        ad_consent: ctx.adConsent === true,
      },
    },
    query: { fields: CART_FIELDS },
  });
  (await cookies()).set(CART_COOKIE, cart.id, { ...cookieBase, maxAge: CART_COOKIE_DAYS * 86400 });
  return cart;
}

export async function updateCartMetadata(cart: MedusaCart, patch: Record<string, unknown>): Promise<MedusaCart> {
  // Medusa replaces metadata as a whole, so merge first.
  const { cart: updated } = await medusa<{ cart: MedusaCart }>(`/store/carts/${cart.id}`, {
    method: "POST",
    body: { metadata: { ...(cart.metadata ?? {}), ...patch } },
    query: { fields: CART_FIELDS },
  });
  return updated;
}

/** Adds the cheapest delivery option for the cart's address when none is set. Medusa keeps the amount up to date. */
export async function ensureShippingMethod(cart: MedusaCart): Promise<MedusaCart> {
  if (!cart.items?.length || cart.shipping_methods?.length) return cart;
  const { shipping_options } = await medusa<{
    shipping_options: { id: string; amount: number | null; calculated_price?: { calculated_amount: number | null } }[];
  }>("/store/shipping-options", { query: { cart_id: cart.id } });
  const cheapest = [...shipping_options].sort(
    (a, b) => (a.amount ?? a.calculated_price?.calculated_amount ?? 0) - (b.amount ?? b.calculated_price?.calculated_amount ?? 0),
  )[0];
  if (!cheapest) return cart;
  const { cart: updated } = await medusa<{ cart: MedusaCart }>(`/store/carts/${cart.id}/shipping-methods`, {
    method: "POST",
    body: { option_id: cheapest.id },
    query: { fields: CART_FIELDS },
  });
  return updated;
}

export async function addLines(cart: MedusaCart, lines: { variantId: string; quantity: number }[]): Promise<MedusaCart> {
  let current = cart;
  for (const l of lines) {
    const existing = current.items?.find((i) => i.variant_id === l.variantId);
    const quantity = Math.min(MAX_QUANTITY_PER_LINE, (existing?.quantity ?? 0) + l.quantity);
    if (!existing && (current.items?.length ?? 0) >= MAX_LINES) throw new MedusaError("Too many lines", 400);
    const res = existing
      ? await medusa<{ cart: MedusaCart }>(`/store/carts/${current.id}/line-items/${existing.id}`, {
          method: "POST",
          body: { quantity },
          query: { fields: CART_FIELDS },
        })
      : await medusa<{ cart: MedusaCart }>(`/store/carts/${current.id}/line-items`, {
          method: "POST",
          body: { variant_id: l.variantId, quantity },
          query: { fields: CART_FIELDS },
        });
    current = res.cart;
  }
  return ensureShippingMethod(current);
}

export async function setLineQuantity(cart: MedusaCart, lineId: string, quantity: number): Promise<MedusaCart> {
  if (!cart.items?.some((i) => i.id === lineId)) return cart;
  if (quantity <= 0) {
    await medusa(`/store/carts/${cart.id}/line-items/${lineId}`, { method: "DELETE" });
    return (await fetchCart(cart.id)) ?? cart;
  }
  const { cart: updated } = await medusa<{ cart: MedusaCart }>(`/store/carts/${cart.id}/line-items/${lineId}`, {
    method: "POST",
    body: { quantity: Math.min(MAX_QUANTITY_PER_LINE, quantity) },
    query: { fields: CART_FIELDS },
  });
  return ensureShippingMethod(updated);
}

// ---- Checkout ----

export type CheckoutAddress = {
  name: string;
  line1: string;
  line2?: string;
  town: string;
  postcode: string;
  countryCode: string;
};

function splitName(name: string): { first_name: string; last_name: string } {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return { first_name: parts[0], last_name: "" };
  return { first_name: parts.slice(0, -1).join(" "), last_name: parts[parts.length - 1] };
}

export async function setCheckoutDetails(
  cart: MedusaCart,
  input: { email: string; address: CheckoutAddress; metadata: Record<string, unknown> },
): Promise<MedusaCart> {
  const address = {
    ...splitName(input.address.name),
    address_1: input.address.line1,
    address_2: input.address.line2 || "",
    city: input.address.town,
    postal_code: input.address.postcode,
    country_code: input.address.countryCode,
  };
  const { cart: updated } = await medusa<{ cart: MedusaCart }>(`/store/carts/${cart.id}`, {
    method: "POST",
    body: {
      email: input.email,
      shipping_address: address,
      billing_address: address,
      metadata: { ...(cart.metadata ?? {}), ...input.metadata },
    },
    query: { fields: CART_FIELDS },
  });
  // A new country (e.g. Jersey) drops the old zone's method; add the matching one (D-026).
  return ensureShippingMethod(updated);
}

/** Payment providers enabled for the region, e.g. pp_stripe_stripe, pp_system_default. */
export async function paymentProviders(): Promise<string[]> {
  const region = await getRegion();
  const { payment_providers } = await medusa<{ payment_providers: { id: string; is_enabled?: boolean }[] }>(
    "/store/payment-providers",
    { query: { region_id: region.id } },
  );
  return payment_providers.filter((p) => p.is_enabled !== false).map((p) => p.id);
}

type PaymentSession = { id: string; provider_id: string; data: Record<string, unknown> | null };

export async function startPaymentSession(cart: MedusaCart, providerId: string): Promise<PaymentSession> {
  let collectionId = cart.payment_collection?.id;
  if (!collectionId) {
    const { payment_collection } = await medusa<{ payment_collection: { id: string } }>("/store/payment-collections", {
      method: "POST",
      body: { cart_id: cart.id },
    });
    collectionId = payment_collection.id;
  }
  const { payment_collection } = await medusa<{ payment_collection: { payment_sessions: PaymentSession[] } }>(
    `/store/payment-collections/${collectionId}/payment-sessions`,
    { method: "POST", body: { provider_id: providerId } },
  );
  const session = payment_collection.payment_sessions.find((s) => s.provider_id === providerId);
  if (!session) throw new MedusaError("Payment session was not created", 502);
  return session;
}

export type CompleteResult = { ok: true; orderId: string } | { ok: false; error: string };

export async function completeCart(cartId: string): Promise<CompleteResult> {
  const res = await medusa<
    { type: "order"; order: { id: string } } | { type: "cart"; error?: { message?: string } }
  >(`/store/carts/${cartId}/complete`, { method: "POST" });
  if (res.type !== "order") {
    return { ok: false, error: res.error?.message ?? "Your payment wasn't completed. Please try again." };
  }
  const jar = await cookies();
  jar.delete(CART_COOKIE);
  // Remember this browser's recent orders so /thank-you shows order details only to the buyer.
  const recent = (jar.get(ORDERS_COOKIE)?.value ?? "").split(".").filter(Boolean);
  const next = [res.order.id, ...recent.filter((id) => id !== res.order.id)].slice(0, 5);
  jar.set(ORDERS_COOKIE, next.join("."), { ...cookieBase, maxAge: 30 * 86400 });
  return { ok: true, orderId: res.order.id };
}

export async function cartIdForCompletion(): Promise<string | undefined> {
  return cartIdFromCookie();
}

// ---- Orders ----

export type OrderView = {
  id: string;
  displayId: number | null;
  email: string | null;
  createdAt: string;
  lines: { variantId: string | null; title: string; variantTitle: string; quantity: number; totalPence: number; unitPricePence: number }[];
  itemSubtotalPence: number;
  discountPence: number;
  itemTotalPence: number;
  shippingPence: number;
  totalPence: number;
  shipTo: { name: string; town: string; postcode: string; countryCode: string } | null;
};

/** Only orders placed from this browser (ORDERS_COOKIE) are shown, so an order id in a URL leaks nothing. */
export async function readOwnOrder(orderId: string): Promise<OrderView | null> {
  if (!/^order_[A-Za-z0-9]+$/.test(orderId)) return null;
  const mine = ((await cookies()).get(ORDERS_COOKIE)?.value ?? "").split(".");
  if (!mine.includes(orderId)) return null;
  try {
    const { order } = await medusa<{
      order: {
        id: string;
        display_id: number | null;
        email: string | null;
        created_at: string;
        item_subtotal: number;
        item_total: number;
        discount_total: number;
        shipping_total: number;
        total: number;
        items: MedusaLine[];
        shipping_address: MedusaAddress | null;
      };
    }>(`/store/orders/${orderId}`, {
      query: {
        fields:
          "id,display_id,email,created_at,item_subtotal,item_total,discount_total,shipping_total,total,*items,+items.total,*shipping_address",
      },
    });
    const a = order.shipping_address;
    return {
      id: order.id,
      displayId: order.display_id,
      email: order.email,
      createdAt: order.created_at,
      lines: order.items.map((l) => ({
        variantId: l.variant_id,
        title: l.product_title ?? l.title,
        variantTitle: l.variant_title ?? "",
        quantity: l.quantity,
        unitPricePence: toPence(l.unit_price),
        totalPence: toPence(l.total ?? l.unit_price * l.quantity),
      })),
      itemSubtotalPence: toPence(order.item_subtotal),
      discountPence: toPence(order.discount_total),
      itemTotalPence: toPence(order.item_total),
      shippingPence: toPence(order.shipping_total),
      totalPence: toPence(order.total),
      shipTo: a
        ? {
            name: [a.first_name, a.last_name].filter(Boolean).join(" "),
            town: a.city ?? "",
            postcode: a.postal_code ?? "",
            countryCode: a.country_code ?? "gb",
          }
        : null,
    };
  } catch (e) {
    if (e instanceof MedusaError && e.status === 404) return null;
    throw e;
  }
}
