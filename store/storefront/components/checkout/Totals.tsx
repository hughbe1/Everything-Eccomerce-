import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/money";
import styles from "./checkout.module.css";

export function Totals({
  subtotalPence,
  shippingPence,
  totalPence,
  totalLabel = "Total",
}: {
  subtotalPence: number;
  shippingPence: number;
  totalPence: number;
  totalLabel?: string;
}) {
  return (
    <dl className={styles.totals}>
      <div>
        <dt>Subtotal</dt>
        <dd>{formatPrice(subtotalPence)}</dd>
      </div>
      <div>
        <dt>
          Delivery <span className={styles.sub}>{brand.shipping.method}</span>
        </dt>
        <dd>{shippingPence === 0 ? "Free" : formatPrice(shippingPence)}</dd>
      </div>
      <div className={styles.grand}>
        <dt>{totalLabel}</dt>
        <dd>{formatPrice(totalPence)}</dd>
      </div>
    </dl>
  );
}

export function FreeDeliveryNote({ subtotalPence }: { subtotalPence: number }) {
  const remaining = brand.shipping.freeOverPence - subtotalPence;
  return (
    <p className={styles.note}>
      {remaining > 0
        ? `Spend ${formatPrice(remaining)} more for free UK delivery.`
        : "Your order qualifies for free UK delivery."}{" "}
      Dispatched in {brand.shipping.dispatchDays}.
    </p>
  );
}
