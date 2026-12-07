import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/money";
import styles from "./checkout.module.css";

type TotalsInput = {
  itemSubtotalPence: number;
  discountPence: number;
  shippingPence: number | null;
  shippingMethod?: string | null;
  totalPence: number;
};

/** Medusa's totals. Delivery is always shown before checkout (CRA/CCR: total price including delivery). */
export function Totals({ cart, totalLabel = "Total" }: { cart: TotalsInput; totalLabel?: string }) {
  return (
    <dl className={styles.totals}>
      <div>
        <dt>Items</dt>
        <dd>{formatPrice(cart.itemSubtotalPence)}</dd>
      </div>
      {cart.discountPence > 0 && (
        <div>
          <dt>Offers</dt>
          <dd>−{formatPrice(cart.discountPence)}</dd>
        </div>
      )}
      <div>
        <dt>
          Delivery <span className={styles.sub}>{cart.shippingMethod ?? brand.shipping.method}</span>
        </dt>
        <dd>{cart.shippingPence === null ? "Calculated next" : cart.shippingPence === 0 ? "Free" : formatPrice(cart.shippingPence)}</dd>
      </div>
      <div className={styles.grand}>
        <dt>{totalLabel}</dt>
        <dd>{formatPrice(cart.totalPence)}</dd>
      </div>
    </dl>
  );
}

export function FreeDeliveryNote({ itemTotalPence }: { itemTotalPence: number }) {
  const remaining = brand.shipping.freeOverPence - itemTotalPence;
  return (
    <p className={styles.note}>
      {remaining > 0
        ? `Spend ${formatPrice(remaining)} more for free delivery.`
        : "Your order qualifies for free delivery."}{" "}
      Dispatched in {brand.shipping.dispatchDays}. We deliver to {brand.shipping.area}.
    </p>
  );
}
