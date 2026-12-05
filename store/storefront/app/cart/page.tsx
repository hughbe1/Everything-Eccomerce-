import { CartView } from "@/components/checkout/CartView";
import styles from "@/components/checkout/checkout.module.css";

export const metadata = { title: "Bag", robots: { index: false } };

export default function CartPage() {
  return (
    <section className="page">
      <div className={`wrap ${styles.stack}`}>
        <h1 className={styles.pageTitle}>Your bag</h1>
        <CartView />
      </div>
    </section>
  );
}
