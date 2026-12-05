// Stripe Checkout (hosted payment page), test mode until the owner adds live keys.
// Server only: reads STRIPE_SECRET_KEY, which must never reach the browser.
import Stripe from "stripe";
import { brand } from "@/lib/brand";
import type { ConfirmResult, PaymentProvider, PricedOrder } from "@/lib/payments/types";

let client: Stripe | null = null;
function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

async function createCheckout(order: PricedOrder, { origin }: { origin: string }) {
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    currency: "gbp",
    customer_email: order.email,
    line_items: order.lines.map((l) => ({
      quantity: l.quantity,
      price_data: {
        currency: "gbp",
        unit_amount: l.unitPricePence,
        product_data: {
          name: l.productTitle,
          description: l.isGift ? `${l.variantTitle} · Gift` : l.variantTitle,
          metadata: { variant_id: l.variantId, gift: l.isGift ? "1" : "0" },
        },
      },
    })),
    // Shipping is its own amount, computed on our server, never bundled into item prices.
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: order.shippingMethod,
          fixed_amount: { amount: order.shippingPence, currency: "gbp" },
        },
      },
    ],
    // The address was collected and validated (UK only) on our checkout page, so it is attached
    // to the payment instead of asking the shopper to type it again on Stripe.
    payment_intent_data: {
      shipping: {
        name: order.address.name,
        address: {
          line1: order.address.line1,
          line2: order.address.line2,
          city: order.address.town,
          postal_code: order.address.postcode,
          country: "GB",
        },
      },
      metadata: { store: brand.id },
    },
    metadata: {
      store: brand.id,
      marketing_consent: order.marketingConsent ? "yes" : "no",
      server_total_pence: String(order.totalPence),
    },
    success_url: `${origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout`,
  });
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return { redirectUrl: session.url };
}

async function confirm(sessionId: string): Promise<ConfirmResult> {
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] });
  } catch {
    return { status: "not_found", message: "We couldn't find that order." };
  }
  if (session.payment_status !== "paid") {
    return { status: "unpaid", message: "We haven't received payment for this order yet." };
  }

  const items = await stripe().checkout.sessions.listLineItems(sessionId, {
    limit: 100,
    expand: ["data.price.product"],
  });
  const lines = items.data.map((li) => {
    const product = li.price?.product;
    const p = product && typeof product === "object" && !("deleted" in product && product.deleted) ? product : null;
    const isGift = p?.metadata?.gift === "1";
    const variantTitle = (p?.description ?? "").replace(/ · Gift$/, "");
    return {
      variantId: p?.metadata?.variant_id ?? null,
      title: li.description ?? p?.name ?? "Item",
      variantTitle,
      quantity: li.quantity ?? 1,
      isGift,
      amountPence: li.amount_total,
    };
  });

  const pi = typeof session.payment_intent === "object" ? session.payment_intent : null;
  const ship = pi?.shipping;
  const shippingPence = session.shipping_cost?.amount_total ?? 0;
  const totalPence = session.amount_total ?? 0;
  return {
    status: "paid",
    order: {
      orderId: session.id,
      provider: "stripe",
      email: session.customer_details?.email ?? session.customer_email ?? null,
      lines,
      subtotalPence: session.amount_subtotal ?? totalPence - shippingPence,
      shippingPence,
      totalPence,
      shipTo: ship
        ? { name: ship.name ?? "", town: ship.address?.city ?? "", postcode: ship.address?.postal_code ?? "" }
        : null,
    },
  };
}

export const stripeProvider: PaymentProvider = { id: "stripe", createCheckout, confirm };
