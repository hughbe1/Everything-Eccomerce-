// Picks the payment provider. Server only.
//
// - STRIPE_SECRET_KEY set      -> Stripe Checkout (test or live, depending on the key)
// - not set, not production    -> dev-only mock payment (no money moves)
// - not set, production        -> payments are unavailable (the API answers 503)
//
// PayPal seam: add `lib/payments/paypal.ts` exporting a PaymentProvider, let the checkout request
// carry a `method` ("card" | "paypal"), and route here. /thank-you routes by reference prefix
// in `providerForReference`, so give PayPal references their own prefix.
import { MOCK_PREFIX, mockProvider } from "@/lib/payments/mock";
import { isStripeConfigured, stripeProvider } from "@/lib/payments/stripe";
import type { PaymentProvider } from "@/lib/payments/types";

export function getCheckoutProvider(): PaymentProvider | null {
  if (isStripeConfigured()) return stripeProvider;
  if (process.env.NODE_ENV !== "production") return mockProvider;
  return null;
}

/** Which provider issued a reference that came back on /thank-you. */
export function providerForReference(reference: string): PaymentProvider | null {
  if (reference.startsWith("cs_") && isStripeConfigured()) return stripeProvider;
  if (reference.startsWith(MOCK_PREFIX) && process.env.NODE_ENV !== "production") return mockProvider;
  return null;
}
