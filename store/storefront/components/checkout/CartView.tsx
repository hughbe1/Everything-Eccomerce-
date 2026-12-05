"use client";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { MAX_QUANTITY_PER_LINE } from "@/lib/payments/validation";
import { PromotionTerms } from "./PromotionTerms";
import { FreeDeliveryNote, Totals } from "./Totals";
import { useHydrated } from "./useHydrated";
import styles from "./checkout.module.css";

export function CartView() {
  const hydrated = useHydrated();
  const { lines, subtotalPence, shippingPence, totalPence, setQuantity, removeItem } = useCart();

  if (!hydrated) {
    return <p className="muted">Loading your bag…</p>;
  }

  if (lines.length === 0) {
    return (
      <div className={styles.empty}>
        <p>Your bag is empty.</p>
        <Link href="/" className="btn">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      <ul className={styles.lines} aria-label="Items in your bag">
        {lines.map((l) => (
          <li key={l.variantId} className={styles.line}>
            <div className={styles.thumb}>
              <Image src={l.product.image.src} alt={l.product.image.alt} fill sizes="96px" style={{ objectFit: "cover" }} />
            </div>
            <div className={styles.lineBody}>
              <div className={styles.lineHead}>
                <div>
                  <h2 className={styles.lineTitle}>
                    <Link href={`/products/${l.product.handle}`}>{l.product.title}</Link>
                  </h2>
                  <p className={styles.sub}>{l.variant.title}</p>
                  {l.isGift && <span className="tag">Gift</span>}
                </div>
                <p className={styles.price}>{formatPrice(l.lineTotalPence)}</p>
              </div>
              <div className={styles.lineActions}>
                <div className={styles.stepper} role="group" aria-label={`Quantity of ${l.product.title}, ${l.variant.title}`}>
                  <button
                    type="button"
                    onClick={() => setQuantity(l.variantId, l.quantity - 1)}
                    aria-label={l.quantity === 1 ? `Remove ${l.product.title}` : "Decrease quantity"}
                  >
                    −
                  </button>
                  <output aria-live="polite">{l.quantity}</output>
                  <button
                    type="button"
                    onClick={() => setQuantity(l.variantId, l.quantity + 1)}
                    disabled={l.quantity >= MAX_QUANTITY_PER_LINE}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <button type="button" className={styles.linkBtn} onClick={() => removeItem(l.variantId)}>
                  Remove<span className={styles.srOnly}> {l.product.title}, {l.variant.title}</span>
                </button>
              </div>
              {l.quantity > 1 && <p className={styles.sub}>{formatPrice(l.variant.pricePence)} each</p>}
            </div>
          </li>
        ))}
      </ul>

      <aside className={styles.summary} aria-label="Order summary">
        <h2 className={styles.summaryTitle}>Summary</h2>
        <Totals subtotalPence={subtotalPence} shippingPence={shippingPence} totalPence={totalPence} />
        <FreeDeliveryNote subtotalPence={subtotalPence} />
        <Link href="/checkout" className="btn block">
          Checkout · {formatPrice(totalPence)}
        </Link>
        <PromotionTerms />
      </aside>
    </div>
  );
}
