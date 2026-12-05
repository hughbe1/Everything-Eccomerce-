// Server-side order pricing. The browser sends only variant IDs, quantities, gift flags and the
// address; every price and the shipping charge are recomputed here from lib/catalog and lib/shipping.
import { brand } from "@/lib/brand";
import { getVariant } from "@/lib/catalog";
import { shippingFor } from "@/lib/shipping";
import type { PricedLine, PricedOrder } from "@/lib/payments/types";
import {
  MAX_LINES,
  MAX_QUANTITY_PER_LINE,
  normalisePostcode,
  validateContactAndAddress,
  type FieldErrors,
} from "@/lib/payments/validation";

export type PriceResult =
  | { ok: true; order: PricedOrder }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Prices raw lines (variant id, quantity, gift) against the catalog. Rejects anything unexpected. */
export function priceLines(rawLines: unknown): { ok: true; lines: PricedLine[] } | { ok: false; error: string } {
  if (!Array.isArray(rawLines) || rawLines.length === 0) return { ok: false, error: "Your bag is empty." };
  if (rawLines.length > MAX_LINES) return { ok: false, error: `A bag can hold up to ${MAX_LINES} different items.` };

  const seen = new Set<string>();
  const lines: PricedLine[] = [];
  for (const raw of rawLines) {
    if (!isObject(raw) || typeof raw.variantId !== "string") return { ok: false, error: "Invalid basket line." };
    const found = getVariant(raw.variantId);
    if (!found) return { ok: false, error: "One of the items in your bag is no longer available." };
    if (seen.has(raw.variantId)) return { ok: false, error: "Duplicate basket line." };
    seen.add(raw.variantId);

    const q = raw.quantity;
    if (typeof q !== "number" || !Number.isInteger(q) || q < 1 || q > MAX_QUANTITY_PER_LINE) {
      return { ok: false, error: `Quantity must be a whole number from 1 to ${MAX_QUANTITY_PER_LINE}.` };
    }
    if (raw.isGift !== undefined && typeof raw.isGift !== "boolean") return { ok: false, error: "Invalid gift flag." };

    const unit = found.variant.pricePence;
    lines.push({
      variantId: found.variant.id,
      productTitle: found.product.title,
      variantTitle: found.variant.title,
      quantity: q,
      isGift: raw.isGift === true,
      unitPricePence: unit,
      lineTotalPence: unit * q,
    });
  }
  return { ok: true, lines };
}

/** Validates and prices a checkout request body. Never reads a price from the request. */
export function priceCheckoutRequest(body: unknown): PriceResult {
  if (!isObject(body)) return { ok: false, error: "Invalid request." };

  const priced = priceLines(body.lines);
  if (!priced.ok) return priced;

  const address = isObject(body.address) ? body.address : {};
  const fieldErrors = validateContactAndAddress({
    email: body.email,
    name: address.name,
    line1: address.line1,
    line2: address.line2,
    town: address.town,
    postcode: address.postcode,
  });
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Check your details and try again.", fieldErrors };
  }
  if (address.country !== undefined && address.country !== "GB") {
    return { ok: false, error: "We only deliver to UK addresses at the moment." };
  }
  if (body.marketingConsent !== undefined && typeof body.marketingConsent !== "boolean") {
    return { ok: false, error: "Invalid request." };
  }

  const subtotalPence = priced.lines.reduce((s, l) => s + l.lineTotalPence, 0);
  const shippingPence = shippingFor(subtotalPence);
  const line2 = typeof address.line2 === "string" ? address.line2.trim() : "";

  return {
    ok: true,
    order: {
      email: String(body.email).trim(),
      address: {
        name: String(address.name).trim(),
        line1: String(address.line1).trim(),
        ...(line2 ? { line2 } : {}),
        town: String(address.town).trim(),
        postcode: normalisePostcode(String(address.postcode)),
        country: "GB",
      },
      marketingConsent: body.marketingConsent === true,
      lines: priced.lines,
      subtotalPence,
      shippingPence,
      shippingMethod: brand.shipping.method,
      totalPence: subtotalPence + shippingPence,
      currency: "GBP",
    },
  };
}
