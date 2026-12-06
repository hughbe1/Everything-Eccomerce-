// DEV-ONLY MOCK PAYMENT. Used when STRIPE_SECRET_KEY is not set, so the checkout flow can be
// clicked through locally without a Stripe account. No money moves and no order is stored.
// It refuses to run when NODE_ENV=production.
//
// The "order reference" is a signed token holding the variant IDs, quantities and delivery name,
// so /thank-you can re-verify it and re-price it from the catalog (nothing is trusted from the URL).
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { priceLines } from "@/lib/payments/order";
import { shippingFor } from "@/lib/shipping";
import type { ConfirmResult, PaymentProvider, PricedOrder } from "@/lib/payments/types";

export const MOCK_PREFIX = "mock_";

export function assertMockAllowed(): void {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The dev-only mock payment cannot run in production. Set STRIPE_SECRET_KEY.");
  }
}

function signingKey(): string {
  // Only ever used outside production (see assertMockAllowed), so a fixed fallback is acceptable.
  return process.env.MOCK_PAYMENT_SIGNING_KEY || "dev-only-mock-payment-signing-key";
}

function sign(payload: string): string {
  return createHmac("sha256", signingKey()).update(payload).digest("base64url");
}

type MockPayload = {
  id: string;
  email: string;
  shipTo: { name: string; town: string; postcode: string };
  lines: [variantId: string, quantity: number, isGift: 0 | 1][];
};

async function createCheckout(order: PricedOrder, { origin }: { origin: string }) {
  assertMockAllowed();
  const payload: MockPayload = {
    id: `${MOCK_PREFIX}${randomBytes(6).toString("hex")}`,
    email: order.email,
    shipTo: { name: order.address.name, town: order.address.town, postcode: order.address.postcode },
    lines: order.lines.map((l) => [l.variantId, l.quantity, l.isGift ? 1 : 0]),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const token = `${MOCK_PREFIX}${body}.${sign(body)}`;
  return { redirectUrl: `${origin}/thank-you?session_id=${encodeURIComponent(token)}` };
}

async function confirm(token: string): Promise<ConfirmResult> {
  assertMockAllowed();
  const notFound = { status: "not_found", message: "We couldn't find that order." } as const;
  if (!token.startsWith(MOCK_PREFIX)) return notFound;
  const [body, sig] = token.slice(MOCK_PREFIX.length).split(".");
  if (!body || !sig) return notFound;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return notFound;

  let payload: MockPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return notFound;
  }
  const priced = priceLines(payload.lines.map(([variantId, quantity, g]) => ({ variantId, quantity, isGift: g === 1 })));
  if (!priced.ok) return notFound;

  const subtotalPence = priced.lines.reduce((s, l) => s + l.lineTotalPence, 0);
  const shippingPence = shippingFor(subtotalPence);
  return {
    status: "paid",
    order: {
      orderId: payload.id,
      provider: "mock",
      email: payload.email,
      lines: priced.lines.map((l) => ({
        variantId: l.variantId,
        title: l.productTitle,
        variantTitle: l.variantTitle,
        quantity: l.quantity,
        isGift: l.isGift,
        amountPence: l.lineTotalPence,
      })),
      subtotalPence,
      shippingPence,
      totalPence: subtotalPence + shippingPence,
      shipTo: payload.shipTo,
    },
  };
}

export const mockProvider: PaymentProvider = { id: "mock", createCheckout, confirm };
