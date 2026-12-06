// POST /api/checkout
// Body: { email, address: { name, line1, line2?, town, postcode }, marketingConsent?, lines: [{ variantId, quantity, isGift? }] }
// Any prices in the body are ignored: the order is re-priced from the catalog and shipping rules here.
// 200 { url, provider } | 400 { error, fieldErrors? } | 502/503 { error }
import type { NextRequest } from "next/server";
import { getCheckoutProvider } from "@/lib/payments";
import { priceCheckoutRequest } from "@/lib/payments/order";

const MAX_BODY_BYTES = 16_000;

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return Response.json({ error: "Request too large." }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const priced = priceCheckoutRequest(body);
  if (!priced.ok) {
    return Response.json({ error: priced.error, fieldErrors: priced.fieldErrors }, { status: 400 });
  }

  const provider = getCheckoutProvider();
  if (!provider) {
    return Response.json({ error: "Payments aren't available right now. Please try again later." }, { status: 503 });
  }

  const origin = process.env.SITE_URL?.replace(/\/$/, "") || request.nextUrl.origin;
  try {
    const { redirectUrl } = await provider.createCheckout(priced.order, { origin });
    return Response.json({ url: redirectUrl, provider: provider.id });
  } catch (err) {
    console.error("[checkout] could not create payment", err);
    return Response.json({ error: "We couldn't start the payment. Please try again." }, { status: 502 });
  }
}
