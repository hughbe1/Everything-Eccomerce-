import Link from "next/link";
import { Suspense } from "react";
import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/money";
import { providerForReference } from "@/lib/payments";
import { getDiceRoll } from "@/lib/payments/dice";
import { DiceReveal } from "@/components/checkout/DiceReveal";
import { ThankYouEffects } from "@/components/checkout/ThankYouEffects";
import { Totals } from "@/components/checkout/Totals";
import styles from "@/components/checkout/checkout.module.css";

export const metadata = { title: "Thank you", robots: { index: false } };

function Problem({ message }: { message: string }) {
  return (
    <div className={styles.empty}>
      <h1>We couldn&rsquo;t confirm this order</h1>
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
  const raw = (await searchParams).session_id;
  const reference = typeof raw === "string" ? raw : "";
  const provider = reference ? providerForReference(reference) : null;
  if (!provider) return <Problem message="That order reference isn't valid." />;

  const result = await provider.confirm(reference);
  if (result.status !== "paid") return <Problem message={result.message} />;
  const { order } = result;
  const dice = brand.promotion.enabled
    ? await getDiceRoll(order.orderId, { itemTotalPence: order.subtotalPence })
    : null;

  return (
    <>
      <ThankYouEffects order={order} />
      <p className="eyebrow">Order confirmed</p>
      <h1 className={styles.pageTitle}>Thank you{order.shipTo?.name ? `, ${order.shipTo.name.split(" ")[0]}` : ""}.</h1>
      {order.provider === "mock" && (
        <p className={styles.previewBadge}>
          Dev-only mock payment: no money was taken and no order was created. Set STRIPE_SECRET_KEY to use Stripe test mode.
        </p>
      )}
      <p className={styles.note}>
        {order.email && order.provider !== "mock" ? `A confirmation is on its way to ${order.email}. ` : ""}
        We dispatch in {brand.shipping.dispatchDays} by {brand.shipping.method}. You can cancel within {brand.returnsDays} days
        of delivery.
      </p>

      {dice && <DiceReveal result={dice} />}

      <div className={styles.layout}>
        <section aria-labelledby="summary-title" className={styles.summary}>
          <h2 id="summary-title" className={styles.summaryTitle}>
            Order summary
          </h2>
          <ul className={styles.miniLines}>
            {order.lines.map((l, i) => (
              <li key={i}>
                <span>
                  {l.title}{" "}
                  <span className={styles.sub}>
                    · {l.variantTitle}
                    {l.isGift ? " · Gift" : ""} · × {l.quantity}
                  </span>
                </span>
                <span>{formatPrice(l.amountPence)}</span>
              </li>
            ))}
          </ul>
          <Totals subtotalPence={order.subtotalPence} shippingPence={order.shippingPence} totalPence={order.totalPence} totalLabel="Total paid" />
          {order.shipTo && (
            <p className={styles.sub}>
              Delivering to {order.shipTo.name}, {order.shipTo.town}, {order.shipTo.postcode}
            </p>
          )}
          <p className={styles.sub}>Order reference: {order.orderId.slice(0, 32)}</p>
        </section>
      </div>
      <p>
        <Link href="/" className="btn ghost">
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
