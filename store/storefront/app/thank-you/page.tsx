import Link from "next/link";
import { Suspense } from "react";
import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/money";
import { readOwnOrder } from "@/lib/cart-server";
import { getDiceRoll } from "@/lib/payments/dice";
import { DiceReveal } from "@/components/checkout/DiceReveal";
import { ThankYouEffects } from "@/components/checkout/ThankYouEffects";
import { Totals } from "@/components/checkout/Totals";
import styles from "@/components/checkout/checkout.module.css";

export const metadata = { title: "Thank you", robots: { index: false } };

function Problem({ message }: { message: string }) {
  return (
    <div className={styles.empty}>
      <h1>We couldn&rsquo;t show this order</h1>
      <p>{message}</p>
      <p className={styles.sub}>
        If you&rsquo;ve paid, your confirmation email is the record of your order. Otherwise you can try again from your bag.
      </p>
      <Link href="/cart" className="btn">
        Back to bag
      </Link>
    </div>
  );
}

async function Confirmation({ searchParams }: { searchParams: PageProps<"/thank-you">["searchParams"] }) {
  const raw = (await searchParams).order;
  const orderId = typeof raw === "string" ? raw : "";
  const order = orderId ? await readOwnOrder(orderId) : null;
  if (!order) return <Problem message="Order details are only shown in the browser that placed the order." />;

  const country = order.shipTo?.countryCode ?? "gb";
  const diceEligible = brand.promotion.enabled && brand.promotion.countries.includes(country);
  const dice = diceEligible ? await getDiceRoll(order.id, { itemTotalPence: order.itemTotalPence }) : null;

  return (
    <>
      <ThankYouEffects
        order={order}
        dice={dice?.roll ? { roll: dice.roll.roll, won: dice.roll.won, preview: dice.preview } : null}
      />
      <p className="eyebrow">Order confirmed{order.displayId ? ` · #${order.displayId}` : ""}</p>
      <h1 className={styles.pageTitle}>Thank you{order.shipTo?.name ? `, ${order.shipTo.name.split(" ")[0]}` : ""}.</h1>
      <p className={styles.note}>
        {order.email ? `A confirmation is on its way to ${order.email}. ` : ""}
        We dispatch in {brand.shipping.dispatchDays} by {brand.shipping.method}. You can cancel within {brand.returnsDays} days
        of delivery.
      </p>

      {dice && <DiceReveal result={dice} />}
      {brand.promotion.enabled && !diceEligible && (
        <p className={styles.note}>
          Orders delivered to the Channel Islands or the Isle of Man aren&rsquo;t included in the dice roll (
          <Link href={brand.promotion.termsPath}>terms</Link>).
        </p>
      )}

      <div className={styles.layout}>
        <section aria-labelledby="summary-title" className={styles.summary}>
          <h2 id="summary-title" className={styles.summaryTitle}>
            Order summary
          </h2>
          <ul className={styles.miniLines}>
            {order.lines.map((l, i) => (
              <li key={i}>
                <span>
                  {l.title} <span className={styles.sub}>· {l.variantTitle} · × {l.quantity}</span>
                </span>
                <span>{formatPrice(l.totalPence)}</span>
              </li>
            ))}
          </ul>
          <Totals
            cart={{
              itemSubtotalPence: order.itemSubtotalPence,
              discountPence: order.discountPence,
              shippingPence: order.shippingPence,
              totalPence: order.totalPence,
            }}
            totalLabel="Total paid"
          />
          {order.shipTo && (
            <p className={styles.sub}>
              Delivering to {order.shipTo.name}, {order.shipTo.town}, {order.shipTo.postcode}
            </p>
          )}
        </section>
      </div>
      <p>
        <Link href="/shop" className="btn ghost">
          Continue shopping
        </Link>
      </p>
    </>
  );
}

export default function ThankYouPage(props: PageProps<"/thank-you">) {
  return (
    <section className="page">
      <div className={`wrap ${styles.stack}`}>
        <Suspense fallback={<p className="muted">Confirming your order…</p>}>
          <Confirmation searchParams={props.searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
