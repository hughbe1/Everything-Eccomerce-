import { CartView } from "@/components/checkout/CartView";
import styles from "@/components/checkout/checkout.module.css";
import { listProducts } from "@/lib/catalog";

export const metadata = { title: "Bag", robots: { index: false } };

export default async function CartPage() {
  const images = Object.fromEntries((await listProducts()).map((p) => [p.handle, { src: p.image.src, alt: p.image.alt }]));
  return (
    <section className="page">
      <div className={`wrap ${styles.stack}`}>
        <h1 className={styles.pageTitle}>Your bag</h1>
        <CartView images={images} />
      </div>
    </section>
  );
}
