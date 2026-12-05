"use client";
// Price, option pickers, gift flag, promotion terms, delivery estimate and the add-to-bag CTA
// (plus the mobile sticky bar, which shares the same state).
import { useId, useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { OptionPicker } from "./OptionPicker";
import { DeliveryEstimate } from "./DeliveryEstimate";
import styles from "./product.module.css";

type Added = { title: string; isGift: boolean };

export function ProductBuyBox({ product }: { product: Product }) {
  const { addItem } = useCart();
  const giftId = useId();
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(product.options.map((o) => [o.title, product.variants[0]?.options[o.title] ?? o.values[0]])),
  );
  const [isGift, setIsGift] = useState(false);
  const [added, setAdded] = useState<Added | null>(null);

  const variant = product.variants.find((v) => product.options.every((o) => v.options[o.title] === selected[o.title]));
  const price = formatPrice(variant?.pricePence ?? product.pricePence);
  const summary = [...product.options.map((o) => selected[o.title]), price].join(" · ");

  function choose(title: string, value: string) {
    setSelected((s) => ({ ...s, [title]: value }));
    setAdded(null);
  }

  function add() {
    if (!variant) return;
    addItem(variant.id, 1, { isGift });
    setAdded({ title: product.options.length ? variant.title : "", isGift });
  }

  return (
    <>
      <p className={styles.price}>{price}</p>

      {product.options.map((o) => (
        <OptionPicker key={o.title} option={o} value={selected[o.title]} onChange={(v) => choose(o.title, v)} />
      ))}

      <label className={styles.check} htmlFor={giftId}>
        <input id={giftId} type="checkbox" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} />
        <span>
          <b>This is a gift</b>
          <br />
          <span className="muted">Free handwritten card, and prices are hidden on the delivery note.</span>
        </span>
      </label>

      {brand.promotion.enabled && (
        <div className={styles.promo}>
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <rect x="2" y="2" width="14" height="14" />
            <circle cx="6" cy="6" r="1" />
            <circle cx="12" cy="6" r="1" />
            <circle cx="9" cy="9" r="1" />
            <circle cx="6" cy="12" r="1" />
            <circle cx="12" cy="12" r="1" />
          </svg>
          <span>
            <b>{brand.promotion.short}</b> {brand.promotion.terms}
          </span>
        </div>
      )}

      <DeliveryEstimate pricePence={variant?.pricePence ?? product.pricePence} />

      <button className="btn block" type="button" onClick={add} disabled={!variant}>
        {variant ? `Add to bag · ${price}` : "Unavailable in this combination"}
      </button>

      <div role="status" className={styles.confirmWrap}>
        {added && (
          <p className={styles.confirm}>
            <span>
              Added to your bag: {product.title}
              {added.title && ` (${added.title})`}
              {added.isGift && ", as a gift"}.
            </span>
            <Link href="/cart">View bag</Link>
          </p>
        )}
      </div>

      <p className={styles.trustline}>
        Free UK delivery over {formatPrice(brand.shipping.freeOverPence)} · {brand.returnsDays}-day returns
      </p>

      <div className={styles.stickybuy}>
        <div>
          <b>{product.title}</b>
          <span>{summary}</span>
        </div>
        {added ? (
          <Link className="btn" href="/cart">
            View bag
          </Link>
        ) : (
          <button className="btn" type="button" onClick={add} disabled={!variant}>
            Add to bag
          </button>
        )}
      </div>
    </>
  );
}
