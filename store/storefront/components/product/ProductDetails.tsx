// Specs grid and accordions. Native <details>, so they work without JavaScript and are keyboard-accessible.
import type { Product } from "@/lib/catalog";
import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/money";
import { formatHour } from "./delivery";
import styles from "./product.module.css";

export function ProductSpecs({ product }: { product: Product }) {
  return (
    <dl className={styles.specs}>
      {product.specs.map((s) => (
        <div key={s.label}>
          <dt>{s.label}</dt>
          <dd>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProductAccordions({ product }: { product: Product }) {
  const { method, freeOverPence, flatPence, dispatchCutoffHour, dispatchDays } = brand.shipping;
  const care = product.specs.find((s) => s.label === "Care")?.value;

  return (
    <div className={styles.acc}>
      <details open>
        <summary>Details &amp; specs</summary>
        <div className={styles.ans}>
          <p>{product.description}</p>
          {product.includes && (
            <p>
              In the box: {product.includes.join(" · ")}.
            </p>
          )}
          <ul>
            {product.specs.map((s) => (
              <li key={s.label}>
                {s.label}: {s.value}
              </li>
            ))}
          </ul>
          <p>
            Specs are our planned figures and are confirmed when supplier samples arrive. Silk feels smooth and cool,
            and many people simply prefer sleeping on it. We don’t make health or skin claims.
          </p>
        </div>
      </details>
      <details>
        <summary>Care</summary>
        <div className={styles.ans}>
          <p>{care ? `${care}.` : "Care instructions are on the label."} Dry flat, out of direct sun.</p>
        </div>
      </details>
      <details>
        <summary>Delivery &amp; returns</summary>
        <div className={styles.ans}>
          <p>
            {method}: free on orders over {formatPrice(freeOverPence)}, otherwise {formatPrice(flatPence)}, shown
            before you pay. Dispatched from the UK in {dispatchDays}; order before{" "}
            {formatHour(dispatchCutoffHour)} on a working day for the earliest dispatch.
          </p>
          <p>
            You have {brand.returnsDays} days from delivery to change your mind and return unused items for a refund.
          </p>
        </div>
      </details>
      {brand.promotion.enabled && (
        <details>
          <summary>How the dice roll works</summary>
          <div className={styles.ans}>
            <p>{brand.promotion.short}</p>
            <p>{brand.promotion.terms}</p>
            <p>Prices are the same with or without the roll.</p>
          </div>
        </details>
      )}
    </div>
  );
}
