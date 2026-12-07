"use server";
// Checkout Server Actions: details → Medusa payment session → order in Medusa (D-014).
//
// Payment methods (from the region's enabled providers):
//   pp_stripe_*         card, Apple Pay, Google Pay (and Klarna if switched on in Stripe) via Stripe's Payment Element
//   pp_system_default   "test order" with no payment. Only outside production, or with ALLOW_TEST_ORDERS=true on staging.
// PayPal: shown once the payments agent's provider is enabled in Medusa (see PAYPAL note in handover/notes/storefront.md).
import { brand } from "@/lib/brand";
import {
  cartIdForCompletion,
  completeCart,
  paymentProviders,
  readCart,
  setCheckoutDetails,
  startPaymentSession,
  toCartView,
} from "@/lib/cart-server";
import type { CartView } from "@/lib/cart-types";
import { MedusaError } from "@/lib/medusa";
import { countryForPostcode, normalisePostcode, validateContactAndAddress, type FieldErrors } from "@/lib/payments/validation";

export type PaymentMethod = "card" | "test";

export async function availablePaymentMethods(): Promise<PaymentMethod[]> {
  try {
    const ids = await paymentProviders();
    const methods: PaymentMethod[] = [];
    if (ids.some((id) => id.startsWith("pp_stripe")) && process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) methods.push("card");
    if (ids.includes("pp_system_default") && testOrdersAllowed()) methods.push("test");
    return methods;
  } catch (e) {
    console.error("[checkout] providers", e);
    return [];
  }
}

function testOrdersAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_TEST_ORDERS === "true";
}

export type PrepareInput = {
  email: string;
  name: string;
  line1: string;
  line2?: string;
  town: string;
  postcode: string;
  marketingConsent: boolean;
  adConsent: boolean;
  method: PaymentMethod;
};

export type PrepareResult =
  | { ok: true; cart: CartView; method: PaymentMethod; clientSecret: string | null }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

/** Saves contact + address on the Medusa cart, picks the delivery zone, and opens a payment session. */
export async function prepareCheckoutAction(input: PrepareInput): Promise<PrepareResult> {
  const fieldErrors = validateContactAndAddress(input ?? {});
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Check the highlighted fields.", fieldErrors };

  const methods = await availablePaymentMethods();
  if (!methods.includes(input.method)) {
    return { ok: false, error: "Payments aren't available right now. Please try again later." };
  }

  try {
    const cart = await readCart();
    if (!cart || !cart.items?.length) return { ok: false, error: "Your bag is empty." };
    const postcode = normalisePostcode(input.postcode);
    const country = countryForPostcode(postcode);
    const updated = await setCheckoutDetails(cart, {
      email: input.email.trim(),
      address: {
        name: input.name.trim(),
        line1: input.line1.trim(),
        line2: input.line2?.trim(),
        town: input.town.trim(),
        postcode,
        countryCode: country.code,
      },
      metadata: {
        // Per-brand marketing consent (never pre-ticked); A7's group-consent model.
        marketing_consent: input.marketingConsent === true,
        marketing_consent_brand: brand.id,
        ad_consent: input.adConsent === true,
        storefront: brand.id,
      },
    });
    if (!updated.shipping_methods?.length) {
      return { ok: false, error: `Sorry, we can't deliver to ${country.name} yet.` };
    }
    const providerId =
      input.method === "card"
        ? (await paymentProviders()).find((id) => id.startsWith("pp_stripe"))!
        : "pp_system_default";
    const session = await startPaymentSession(updated, providerId);
    const clientSecret = typeof session.data?.client_secret === "string" ? session.data.client_secret : null;
    if (input.method === "card" && !clientSecret) throw new MedusaError("Stripe session has no client secret", 502);
    return { ok: true, cart: toCartView(updated), method: input.method, clientSecret };
  } catch (e) {
    console.error("[checkout] prepare", e);
    return { ok: false, error: "We couldn't start the payment. Please try again." };
  }
}

/** Turns the paid cart into a Medusa order. Medusa checks the payment session is authorised first. */
export async function completeCheckoutAction(): Promise<{ ok: true; orderId: string } | { ok: false; error: string }> {
  try {
    const cartId = await cartIdForCompletion();
    if (!cartId) return { ok: false, error: "Your bag has expired. Please start again." };
    return await completeCart(cartId);
  } catch (e) {
    console.error("[checkout] complete", e);
    return { ok: false, error: "We couldn't confirm your payment. If you were charged, contact us and we'll sort it out." };
  }
}
