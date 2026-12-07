"use client";
// Price, option pickers, the £29 second-pillowcase add-on (set only, D-024), gift flag, promotion terms,
// delivery estimate and the add-to-bag CTA (plus the mobile sticky bar, which shares the same state).
// Adding goes through a Server Action to Medusa, which prices everything (including the add-on discount).
import { useEffect, useId, useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { pounds, track } from "@/lib/analytics";
import { promotionTerms } from "@/lib/promotion";
import { OptionPicker } from "./OptionPicker";
import { DeliveryEstimate } from "./DeliveryEstimate";
import styles from "./product.module.css";

type Added = { title: string; isGift: boolean; addon: boolean };

/** Pillowcase variant ids keyed by "Colour|Pillow size", for the add-on. */
export type AddonVariants = Record<string, string>;

export function ProductBuyBox({ product, addon }: { product: Product; addon?: AddonVariants }) {
  const { addItems, error } = useCart();
  const giftId = useId();
  const addonId = useId();
  const firstInStock = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(product.options.map((o) => [o.title, firstInStock?.options[o.title] ?? o.values[0]])),
  );
  const [isGift, setIsGift] = useState(false);
  const [withAddon, setWithAddon] = useState(false);
  const [added, setAdded] = useState<Added | null>(null);
  const [busy, setBusy] = useState(false);

  const variant = product.variants.find((v) => product.options.every((o) => v.options[o.title] === selected[o.title]));
  const addonVariant = addon?.[`${selected["Colour"]}|${selected["Pillow size"]}`];
  const offer = brand.offers.addonPillowcase;
  const addonOn = Boolean(addon && addonVariant && withAddon);
  const pricePence = (variant?.pricePence ?? product.pricePence) + (addonOn ? offer.pricePence : 0);
  const price = formatPrice(pricePence);
  const summary = [...product.options.map((o) => selected[o.title]), price].join(" · ");
  const canBuy = Boolean(variant?.inStock);

  useEffect(() => {
    track({
      event: "view_item",
      value: pounds(product.pricePence),
      items: [{ item_id: product.variants[0]?.id ?? product.id, item_name: product.title, price: pounds(product.pricePence), quantity: 1 }],
    });
  }, [product]);

  function choose(title: string, value: string) {
    setSelected((s) => ({ ...s, [title]: value }));
    setAdded(null);
  }

  async function add() {
    if (!variant || !canBuy || busy) return;
    setBusy(true);
    const lines = [{ variantId: variant.id, quantity: 1 }];
    if (addonOn && addonVariant) lines.push({ variantId: addonVariant, quantity: 1 });
    const ok = await addItems(lines, { isGift });
    setBusy(false);
    if (!ok) return;
    setAdded({ title: product.options.length ? variant.title : "", isGift, addon: addonOn });
    track({
      event: "add_to_cart",
      value: pounds(pricePence),
      items: [
        { item_id: variant.id, item_name: product.title, item_variant: variant.title, price: pounds(variant.pricePence), quantity: 1 },
        ...(addonOn && addonVariant
          ? [{ item_id: addonVariant, item_name: "Silk Pillowcase (add-on)", item_variant: variant.title, price: pounds(offer.pricePence), quantity: 1 }]
          : []),
      ],
    });
  }

  const label = !variant ? "Unavailable in this combination" : !canBuy ? "Out of stock" : busy ? "Adding…" : `Add to bag · ${price}`;

  return (
    <>
      <p className={styles.price}>{formatPrice(variant?.pricePence ?? product.pricePence)}</p>

      {product.options.map((o) => (
        <OptionPicker key={o.title} option={o} value={selected[o.title]} onChange={(v) => choose(o.title, v)} />
      ))}

      {addon && offer.enabled && (
        <label className={styles.check} htmlFor={addonId}>
          <input
            id={addonId}
            type="checkbox"
            checked={withAddon}
            disabled={!addonVariant}
            onChange={(e) => {
              setWithAddon(e.target.checked);
              setAdded(null);
            }}
          />
          <span>
            <b>Add a second pillowcase, {formatPrice(offer.pricePence)}</b>
            <br />
            <span className="muted">
              Same silk, colour and size ({selected["Colour"]}, {selected["Pillow size"]}), so both sides of the bed match. One
              per set; the price is applied in your bag.
            </span>
          </span>
        </label>
      )}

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
            <b>{brand.promotion.short}</b> {promotionTerms()} <Link href={brand.promotion.termsPath}>Full terms</Link>
          </span>
        </div>
      )}

      <DeliveryEstimate pricePence={pricePence} />

      <button className="btn block" type="button" onClick={add} disabled={!canBuy || busy} aria-busy={busy}>
        {label}
      </button>

      <div role="status" className={styles.confirmWrap}>
        {added && (
          <p className={styles.confirm}>
            <span>
              Added to your bag: {product.title}
              {added.title && ` (${added.title})`}
              {added.addon && " and a second pillowcase"}
              {added.isGift && ", as a gift"}.
            </span>
            <Link href="/cart">View bag</Link>
          </p>
        )}
        {error && !busy && !added && <p className={styles.confirm}>{error}</p>}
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
          <button className="btn" type="button" onClick={add} disabled={!canBuy || busy}>
            {canBuy ? "Add to bag" : "Out of stock"}
          </button>
        )}
      </div>
    </>
  );
}
