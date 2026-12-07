import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import styles from "@/components/checkout/checkout.module.css";
import { Suspense } from "react";
import { availablePaymentMethods } from "@/lib/actions/checkout";

export const metadata = { title: "Checkout", robots: { index: false } };

async function Checkout() {
  const methods = await availablePaymentMethods();
  return <CheckoutForm methods={methods} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || null} />;
}

export default function CheckoutPage() {
  return (
    <section className="page">
      <div className={`wrap ${styles.stack}`}>
        <h1 className={styles.pageTitle}>Checkout</h1>
        <Suspense fallback={<p className="muted">Loading your bag…</p>}>
          <Checkout />
        </Suspense>
      </div>
    </section>
  );
}
