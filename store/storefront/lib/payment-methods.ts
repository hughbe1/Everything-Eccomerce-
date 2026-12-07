// Which payment methods the checkout offers, from the Medusa region's enabled providers. Cached briefly so
// the checkout page can prerender; the real check happens again when a payment session is opened.
import "server-only";
import { cacheLife } from "next/cache";
import { paymentProviders } from "@/lib/cart-server";

export type PaymentMethod = "card" | "test";

export function testOrdersAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_TEST_ORDERS === "true";
}

export async function providerIds(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  return paymentProviders();
}

export async function availablePaymentMethods(): Promise<PaymentMethod[]> {
  let ids: string[];
  try {
    ids = await providerIds();
  } catch (e) {
    console.error("[checkout] could not list payment providers", e);
    return [];
  }
  const methods: PaymentMethod[] = [];
  if (ids.some((id) => id.startsWith("pp_stripe")) && process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) methods.push("card");
  if (ids.includes("pp_system_default") && testOrdersAllowed()) methods.push("test");
  return methods;
}
