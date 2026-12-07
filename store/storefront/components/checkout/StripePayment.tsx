"use client";
// Stripe Payment Element for the PaymentIntent that Medusa's Stripe provider created (client secret from the
// payment session). Stripe confirms the payment in the browser; then the cart is completed in Medusa, which
// checks the PaymentIntent server-side before it creates the order. Redirect-based methods come back through
// /checkout/complete, which completes the cart there.
import { useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";

type Props = {
  publishableKey: string;
  clientSecret: string;
  total: string;
  email: string;
  onPaid: () => Promise<boolean>;
  onError: (message: string) => void;
};

export function StripePayment(props: Props) {
  const stripePromise = useMemo(() => loadStripe(props.publishableKey), [props.publishableKey]);
  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret: props.clientSecret,
        appearance: {
          theme: "flat",
          variables: { borderRadius: "0px", fontFamily: "Inter, system-ui, sans-serif", colorPrimary: "#1F1D1B" },
        },
      }}
    >
      <PayForm {...props} />
    </Elements>
  );
}

function PayForm({ total, email, onPaid, onError }: Props) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);

  async function pay() {
    if (!stripe || !elements || busy) return;
    setBusy(true);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/complete`,
        receipt_email: email || undefined,
      },
      redirect: "if_required",
    });
    if (error) {
      onError(error.message ?? "Your payment didn't go through. Please try again.");
      setBusy(false);
      return;
    }
    if (!(await onPaid())) setBusy(false);
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <PaymentElement options={{ layout: "tabs" }} />
      <button type="button" className="btn block" onClick={pay} disabled={!stripe || busy} aria-busy={busy}>
        {busy ? "Paying…" : `Pay ${total}`}
      </button>
    </div>
  );
}
