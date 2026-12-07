"use client";
// Checkout on our own page: details → Medusa payment session → pay → order created in Medusa (D-014).
// Card payments use Stripe's Payment Element (cards, Apple Pay, Google Pay; Klarna if enabled in Stripe),
// loaded only after the details step so the page stays light. Totals always come from Medusa.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";
import { getConsent } from "@/lib/consent";
import { formatPrice } from "@/lib/money";
import { pounds, track } from "@/lib/analytics";
import { completeCheckoutAction, prepareCheckoutAction } from "@/lib/actions/checkout";
import type { PaymentMethod } from "@/lib/payment-methods";
import type { CartView } from "@/lib/cart-types";
import {
  countryForPostcode,
  validateContactAndAddress,
  type FieldErrors,
  type FieldName,
} from "@/lib/payments/validation";
import { lineOfferNote } from "./CartView";
import { PromotionTerms } from "./PromotionTerms";
import { Totals } from "./Totals";
import styles from "./checkout.module.css";

const StripePayment = dynamic(() => import("./StripePayment").then((m) => m.StripePayment), {
  ssr: false,
  loading: () => <p className="muted">Loading secure payment…</p>,
});

type Values = Record<FieldName, string>;
const EMPTY: Values = { email: "", name: "", line1: "", line2: "", town: "", postcode: "" };
const ORDER: FieldName[] = ["email", "name", "line1", "line2", "town", "postcode"];

function Field({
  id,
  label,
  value,
  error,
  onChange,
  optional,
  ...input
}: {
  id: FieldName;
  label: string;
  value: string;
  error?: string;
  onChange: (v: string) => void;
  optional?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange">) {
  const errId = `${id}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label}
        {optional && <span className={styles.sub}> (optional)</span>}
      </label>
      {error && (
        <p id={errId} className={styles.fieldError}>
          <span className={styles.srOnly}>Error: </span>
          {error}
        </p>
      )}
      <input
        id={id}
        name={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errId : undefined}
        required={!optional}
        {...input}
      />
    </div>
  );
}

type Step = { kind: "details" } | { kind: "pay"; clientSecret: string; cart: CartView };

export function CheckoutForm({ methods, stripeKey }: { methods: PaymentMethod[]; stripeKey: string | null }) {
  const { cart, ready, replace, clear } = useCart();
  const router = useRouter();
  const [values, setValues] = useState<Values>(EMPTY);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<Step>({ kind: "details" });
  const summaryRef = useRef<HTMLDivElement>(null);
  const sentBegin = useRef(false);
  const method: PaymentMethod | undefined = methods.includes("card") && stripeKey ? "card" : methods[0];

  useEffect(() => {
    if (!cart || cart.lines.length === 0 || sentBegin.current) return;
    sentBegin.current = true;
    track({
      event: "begin_checkout",
      value: pounds(cart.itemTotalPence),
      items: cart.lines.map((l) => ({
        item_id: l.variantId,
        item_name: l.productTitle,
        item_variant: l.variantTitle,
        price: pounds(l.totalPence / Math.max(1, l.quantity)),
        quantity: l.quantity,
      })),
    });
  }, [cart]);

  const hasErrors = Object.keys(errors).length > 0 || formError;
  useEffect(() => {
    if (hasErrors) summaryRef.current?.focus();
  }, [errors, formError, hasErrors]);

  if (!ready) return <p className="muted">Loading your bag…</p>;

  if (!cart || cart.lines.length === 0) {
    return (
      <div className={styles.empty}>
        <p>Your bag is empty, so there&rsquo;s nothing to pay for yet.</p>
        <Link href="/shop" className="btn">
          Continue shopping
        </Link>
      </div>
    );
  }

  const set = (k: FieldName) => (v: string) => {
    setValues((prev) => ({ ...prev, [k]: v }));
    if (step.kind === "pay") setStep({ kind: "details" }); // changed details need a fresh payment session
  };
  const country = values.postcode ? countryForPostcode(values.postcode) : null;
  const shown = step.kind === "pay" ? step.cart : cart;
  const island = country && country.code !== "gb";

  async function finish() {
    const done = await completeCheckoutAction();
    if (done.ok) {
      clear();
      router.push(`/thank-you?order=${encodeURIComponent(done.orderId)}`);
      return true;
    }
    setFormError(done.error);
    return false;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const fieldErrors = validateContactAndAddress(values);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0 || !method) {
      if (!method) setFormError("Payments aren't available right now. Please try again later.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await prepareCheckoutAction({
        ...values,
        marketingConsent: marketing,
        adConsent: getConsent().advertising,
        method,
      });
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        setFormError(res.error);
      } else {
        replace(res.cart);
        if (res.method === "card" && res.clientSecret) {
          setStep({ kind: "pay", clientSecret: res.clientSecret, cart: res.cart });
        } else if (await finish()) {
          return; // navigating to /thank-you
        }
      }
    } catch {
      setFormError("We couldn't reach the payment service. Check your connection and try again.");
    }
    setSubmitting(false);
  }

  const errorList = ORDER.filter((k) => errors[k]);
  const total = formatPrice(shown.totalPence);

  return (
    <div className={styles.layout}>
      <form className={styles.form} onSubmit={onSubmit} noValidate aria-describedby="checkout-help">
        {hasErrors && (
          <div ref={summaryRef} tabIndex={-1} role="alert" className={styles.errorSummary} aria-labelledby="error-summary-title">
            <h2 id="error-summary-title">There is a problem</h2>
            <ul>
              {formError && errorList.length === 0 && <li>{formError}</li>}
              {errorList.map((k) => (
                <li key={k}>
                  <a href={`#${k}`}>{errors[k]}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p id="checkout-help" className={styles.note}>
          All fields are required unless marked optional.
        </p>

        <fieldset>
          <legend>Contact</legend>
          <Field id="email" label="Email address" type="email" autoComplete="email" inputMode="email" spellCheck={false}
            value={values.email} error={errors.email} onChange={set("email")} />
          <p className={styles.sub}>For your order confirmation and dice-roll result.</p>
        </fieldset>

        <fieldset>
          <legend>Delivery address</legend>
          <p className={styles.sub}>We deliver to {brand.shipping.area}.</p>
          <Field id="name" label="Full name" autoComplete="name" value={values.name} error={errors.name} onChange={set("name")} />
          <Field id="line1" label="Address line 1" autoComplete="address-line1" value={values.line1} error={errors.line1} onChange={set("line1")} />
          <Field id="line2" label="Address line 2" autoComplete="address-line2" optional value={values.line2} error={errors.line2} onChange={set("line2")} />
          <Field id="town" label="Town or city" autoComplete="address-level2" value={values.town} error={errors.town} onChange={set("town")} />
          <Field id="postcode" label="Postcode" autoComplete="postal-code" autoCapitalize="characters" spellCheck={false}
            className={styles.short} value={values.postcode} error={errors.postcode} onChange={set("postcode")} />
          <div className={styles.field}>
            <span className={styles.label}>Country or territory</span>
            <p aria-live="polite">{country?.name ?? "From your postcode"}</p>
          </div>
          {island && (
            <p className={styles.note} role="status">
              {country.name} orders are delivered by {brand.shipping.method}
              {country.code !== "im" && "; parcels may need a customs declaration and import charges can apply on delivery"}.
              Island orders aren&rsquo;t included in the dice-roll promotion.
            </p>
          )}
        </fieldset>

        <div className={styles.check}>
          <input id="marketing" type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
          <label htmlFor="marketing">
            Email me about new products and offers from {brand.name}. Optional; unsubscribe any time.
          </label>
        </div>

        <div className={styles.payBox}>
          <p className={styles.payTotal}>
            <span>Total to pay, including delivery</span>
            <b>{total}</b>
          </p>
          {step.kind === "pay" && stripeKey ? (
            <StripePayment
              publishableKey={stripeKey}
              clientSecret={step.clientSecret}
              total={total}
              email={values.email}
              onPaid={finish}
              onError={setFormError}
            />
          ) : (
            <button type="submit" className="btn block" disabled={submitting || !method} aria-busy={submitting}>
              {submitting
                ? "Please wait…"
                : method === "card"
                  ? "Continue to payment"
                  : method === "test"
                    ? `Place test order · ${total}`
                    : "Payments unavailable"}
            </button>
          )}
          {method === "test" && (
            <p className={styles.previewBadge}>
              Test mode: no payment is taken. The order is created in Medusa with its built-in test provider. Set up
              Stripe in the backend to take card payments.
            </p>
          )}
          <p className={styles.sub}>
            {method === "card" ? "Card, Apple Pay or Google Pay on the next step. " : ""}
            {brand.returnsDays}-day returns. Sold by {brand.legalEntity}.{" "}
            <Link href="/policies/terms-of-sale">Terms of sale</Link>
          </p>
          <PromotionTerms />
        </div>
      </form>

      <aside className={styles.summary} aria-label="Order summary">
        <h2 className={styles.summaryTitle}>Your order</h2>
        <ul className={styles.miniLines}>
          {shown.lines.map((l) => {
            const note = lineOfferNote(l);
            return (
              <li key={l.id}>
                <span>
                  {l.productTitle}{" "}
                  <span className={styles.sub}>
                    · {l.variantTitle} · × {l.quantity}
                    {note ? ` · ${note}` : ""}
                  </span>
                </span>
                <span>{formatPrice(l.totalPence)}</span>
              </li>
            );
          })}
        </ul>
        {shown.isGift && <p className={styles.sub}>Gift order: handwritten card, prices hidden on the delivery note.</p>}
        <Totals cart={shown} totalLabel="Total to pay" />
        {island && step.kind === "details" && (
          <p className={styles.sub}>Delivery to {country.name} is confirmed when you continue.</p>
        )}
        <Link href="/cart" className={styles.linkBtn}>
          Edit bag
        </Link>
      </aside>
    </div>
  );
}
