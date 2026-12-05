import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import styles from "@/components/checkout/checkout.module.css";

export const metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <section className="page">
      <div className={`wrap ${styles.stack}`}>
        <h1 className={styles.pageTitle}>Checkout</h1>
        <CheckoutForm />
      </div>
    </section>
  );
}
