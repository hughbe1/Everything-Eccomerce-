"use server";
// Basket Server Actions. The browser sends variant ids and quantities only; Medusa prices everything.
import { listProducts } from "@/lib/catalog";
import {
  addLines,
  ensureCart,
  MAX_QUANTITY_PER_LINE,
  readCart,
  setLineQuantity,
  toCartView,
  updateCartMetadata,
} from "@/lib/cart-server";
import { MedusaError } from "@/lib/medusa";
import type { Attribution, CartResult } from "@/lib/cart-types";

const ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "ttclid"] as const;

function cleanAttribution(raw: unknown): Attribution | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Attribution = {};
  for (const k of ATTR_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === "string" && v.trim()) out[k] = v.trim().slice(0, 200);
  }
  return Object.keys(out).length ? out : undefined;
}

function fail(e: unknown, fallback: string): CartResult {
  console.error("[cart]", e);
  const msg =
    e instanceof MedusaError && e.status === 400 && /inventory|stock/i.test(e.message)
      ? "Sorry, we don't have enough of that in stock."
      : fallback;
  return { ok: false, error: msg, cart: null };
}

export async function getCartAction(): Promise<CartResult> {
  try {
    const cart = await readCart();
    return { ok: true, cart: cart ? toCartView(cart) : null };
  } catch (e) {
    return fail(e, "We couldn't load your bag.");
  }
}

export async function addToCartAction(input: {
  lines: { variantId: string; quantity: number }[];
  isGift?: boolean;
  attribution?: Attribution;
  adConsent?: boolean;
}): Promise<CartResult> {
  const lines = Array.isArray(input?.lines) ? input.lines : [];
  if (lines.length === 0 || lines.length > 5) return { ok: false, error: "Nothing to add.", cart: null };
  // Only variants from our own catalogue (sales channel `sleep`) can be added.
  const known = new Set((await listProducts()).flatMap((p) => p.variants.map((v) => v.id)));
  for (const l of lines) {
    if (typeof l?.variantId !== "string" || !known.has(l.variantId)) {
      return { ok: false, error: "That item isn't available.", cart: null };
    }
    if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > MAX_QUANTITY_PER_LINE) {
      return { ok: false, error: `Quantity must be 1 to ${MAX_QUANTITY_PER_LINE}.`, cart: null };
    }
  }
  try {
    let cart = await ensureCart({ attribution: cleanAttribution(input.attribution), adConsent: input.adConsent === true });
    cart = await addLines(cart, lines);
    if (input.isGift === true && cart.metadata?.gift !== true) cart = await updateCartMetadata(cart, { gift: true });
    return { ok: true, cart: toCartView(cart) };
  } catch (e) {
    return fail(e, "We couldn't add that to your bag. Please try again.");
  }
}

export async function setQuantityAction(lineId: string, quantity: number): Promise<CartResult> {
  if (typeof lineId !== "string" || !Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QUANTITY_PER_LINE) {
    return { ok: false, error: "Invalid quantity.", cart: null };
  }
  try {
    const cart = await readCart();
    if (!cart) return { ok: true, cart: null };
    return { ok: true, cart: toCartView(await setLineQuantity(cart, lineId, quantity)) };
  } catch (e) {
    return fail(e, "We couldn't update your bag. Please try again.");
  }
}

export async function setGiftAction(isGift: boolean): Promise<CartResult> {
  try {
    const cart = await readCart();
    if (!cart) return { ok: true, cart: null };
    return { ok: true, cart: toCartView(await updateCartMetadata(cart, { gift: isGift === true })) };
  } catch (e) {
    return fail(e, "We couldn't update your bag. Please try again.");
  }
}

/** Saves the shopper's advertising-consent choice on the open cart (A10 reads `ad_consent` before sending server-side events). */
export async function setAdConsentAction(adConsent: boolean): Promise<void> {
  try {
    const cart = await readCart();
    if (cart && cart.metadata?.ad_consent !== (adConsent === true)) {
      await updateCartMetadata(cart, { ad_consent: adConsent === true, ad_consent_at: new Date().toISOString() });
    }
  } catch (e) {
    console.error("[cart] consent", e);
  }
}
