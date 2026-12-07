import Link from "next/link";
import { brand } from "@/lib/brand";
import { promotionTerms } from "@/lib/promotion";
import styles from "./checkout.module.css";

/** Significant terms of the dice-roll promotion (CAP 8.17), shown next to the checkout and pay buttons. */
export function PromotionTerms() {
  if (!brand.promotion.enabled) return null;
  return (
    <div className={styles.promo}>
      <svg viewBox="0 0 18 18" aria-hidden="true" className={styles.promoIcon}>
        <rect x="2" y="6" width="14" height="10" />
        <path d="M2 9h14M9 6v10" />
      </svg>
      <p>
        <b>{brand.promotion.short}</b> {promotionTerms()} The price is the same whether you roll or not.{" "}
        <Link href={brand.promotion.termsPath}>Full terms</Link>
      </p>
    </div>
  );
}
