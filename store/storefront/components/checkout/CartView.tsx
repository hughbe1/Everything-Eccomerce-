"use client";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";
import type { CartLine } from "@/lib/cart-types";
import { formatPrice } from "@/lib/money";
import { MAX_QUANTITY_PER_LINE } from "@/lib/payments/validation";
import { PromotionTerms } from "./PromotionTerms";
import { FreeDeliveryNote, Totals } from "./Totals";
import styles from "./checkout.module.css";

/** Human label for an automatic promotion on a line. */
export function lineOfferNote(l: CartLine): string | null {
  const offer = brand.offers.addonPillowcase;
  if (!l.discountPence) return null;
  if (l.promotions.includes(offer.promotionCode)) {
    const n = Math.round(l.discountPence / Math.max(1, l.unitPricePence - offer.pricePence));
    return `${n > 1 ? `${n} at` : ""} ${formatPrice(offer.pricePence)} with your Silk Sleep Set`.trim();
  }
  return `Offer applied: −${formatPrice(l.discountPence)}`;
}

export function CartView({ images }: { images: Record<string, { src: string; alt: string }> }) {
  const { cart, ready, pending, error, setQuantity, removeLine, setGift } = useCart();

  if (!ready) return <p className="muted">Loading your bag…</p>;

  if (!cart || cart.lines.length === 0) {
    return (
      <div className={styles.empty}>
        <p>Your bag is empty.</p>
        <Link href="/shop" className="btn">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.layout} aria-busy={pending}>
      <div>
        {error && (
          <p role="alert" className={styles.errorSummary}>
            {error}
          </p>
        )}
        <ul className={styles.lines} aria-label="Items in your bag">
          {cart.lines.map((l) => {
            const img = images[l.productHandle];
            const note = lineOfferNote(l);
            return (
              <li key={l.id} className={styles.line}>
                <div className={styles.thumb}>
                  {img && (
                    // Small fixed-size thumbnail; plain <img> avoids an image-optimiser round trip in the basket.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img.src} alt="" width={96} height={120} loading="lazy" />
                  )}
                </div>
                <div className={styles.lineBody}>
                  <div className={styles.lineHead}>
                    <div>
                      <h2 className={styles.lineTitle}>
                        <Link href={`/products/${l.productHandle}`}>{l.productTitle}</Link>
                      </h2>
                      <p className={styles.sub}>{l.variantTitle}</p>
                      {note && <span className="tag">{note}</span>}
                    </div>
                    <p className={styles.price}>
                      {l.discountPence > 0 && (
                        <span className={styles.sub}>
                          <span className={styles.srOnly}>Before offer: </span>
                          {formatPrice(l.subtotalPence)}
                          <br />
                        </span>
                      )}
                      {formatPrice(l.totalPence)}
                    </p>
                  </div>
                  <div className={styles.lineActions}>
                    <div className={styles.stepper} role="group" aria-label={`Quantity of ${l.productTitle}, ${l.variantTitle}`}>
                      <button
                        type="button"
                        onClick={() => setQuantity(l.id, l.quantity - 1)}
                        disabled={pending}
                        aria-label={l.quantity === 1 ? `Remove ${l.productTitle}` : "Decrease quantity"}
                      >
                        −
                      </button>
                      <output aria-live="polite">{l.quantity}</output>
                      <button
                        type="button"
                        onClick={() => setQuantity(l.id, l.quantity + 1)}
                        disabled={pending || l.quantity >= MAX_QUANTITY_PER_LINE}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className={styles.linkBtn} onClick={() => removeLine(l.id)} disabled={pending}>
                      Remove<span className={styles.srOnly}> {l.productTitle}, {l.variantTitle}</span>
                    </button>
                  </div>
                  {l.quantity > 1 && <p className={styles.sub}>{formatPrice(l.unitPricePence)} each</p>}
                </div>
              </li>
            );
          })}
        </ul>
        <label className={styles.check}>
          <input type="checkbox" checked={cart.isGift} onChange={(e) => setGift(e.target.checked)} disabled={pending} />
          <span>
            <b>This order is a gift</b>
            <br />
            <span className={styles.sub}>Free handwritten card, and prices are hidden on the delivery note.</span>
          </span>
        </label>
      </div>

      <aside className={styles.summary} aria-label="Order summary">
        <h2 className={styles.summaryTitle}>Summary</h2>
        <Totals cart={cart} />
        <FreeDeliveryNote itemTotalPence={cart.itemTotalPence} />
        <Link href="/checkout" className="btn block" aria-disabled={pending}>
          Checkout · {formatPrice(cart.totalPence)}
        </Link>
        <PromotionTerms />
      </aside>
    </div>
  );
}
