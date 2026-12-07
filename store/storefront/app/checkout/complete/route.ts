// Return URL for Stripe payment methods that leave the site (e.g. 3-D Secure redirects, Klarna).
// Completes the Medusa cart (Medusa verifies the PaymentIntent) and sends the shopper to their order.
import type { NextRequest } from "next/server";
import { completeCheckoutAction } from "@/lib/actions/checkout";

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("redirect_status");
  if (status && status !== "succeeded" && status !== "processing") {
    return Response.redirect(new URL("/checkout?payment=failed", request.url), 303);
  }
  const res = await completeCheckoutAction();
  const to = res.ok ? `/thank-you?order=${encodeURIComponent(res.orderId)}` : "/checkout?payment=failed";
  return Response.redirect(new URL(to, request.url), 303);
}
