"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { validateContactAndAddress, type FieldErrors, type FieldName } from "@/lib/payments/validation";
import { pounds, pushEcommerce } from "./analytics";
import { PromotionTerms } from "./PromotionTerms";
import { Totals } from "./Totals";
import { useHydrated } from "./useHydrated";
import styles from "./checkout.module.css";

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

export function CheckoutForm() {
  const hydrated = useHydrated();
  const { lines, subtotalPence, shippingPence, totalPence } = useCart();
  const [values, setValues] = useState<Values>(EMPTY);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const sentBegin = useRef(false);

  useEffect(() => {
    if (!hydrated || lines.length === 0 || sentBegin.current) return;
    sentBegin.current = true;
    pushEcommerce({
      event: "begin_checkout",
      ecommerce: {
        currency: "GBP",
        value: pounds(subtotalPence),
        items: lines.map((l) => ({
          item_id: l.variantId,
          item_name: l.product.title,
          item_variant: l.variant.title,
          price: pounds(l.variant.pricePence),
          quantity: l.quantity,
        })),
      },
    });
  }, [hydrated, lines, subtotalPence]);

  const hasErrors = Object.keys(errors).length > 0 || formError;
  useEffect(() => {
    if (hasErrors) summaryRef.current?.focus();
  }, [errors, formError, hasErrors]);

  if (!hydrated) return <p className="muted">Loading your bag…</p>;

  if (lines.length === 0) {
    return (
      <div className={styles.empty}>
        <p>Your bag is empty, so there&rsquo;s nothing to pay for yet.</p>
        <Link href="/" className="btn">
          Continue shopping
        </Link>
      </div>
    );
  }

  const set = (k: FieldName) => (v: string) => setValues((prev) => ({ ...prev, [k]: v }));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const fieldErrors = validateContactAndAddress(values);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          address: { name: values.name, line1: values.line1, line2: values.line2, town: values.town, postcode: values.postcode },
          marketingConsent: marketing,
          // Only IDs and quantities: the server prices the order itself.
          lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, isGift: l.isGift === true })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; fieldErrors?: FieldErrors };
      if (res.ok && data.url) {
        window.location.assign(data.url);
        return;
      }
      if (data.fieldErrors) setErrors(data.fieldErrors);
      setFormError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setFormError("We couldn't reach the payment service. Check your connection and try again.");
    }
    setSubmitting(false);
  }

  const errorList = ORDER.filter((k) => errors[k]);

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
          <p className={styles.sub}>We deliver to UK addresses only.</p>
          <Field id="name" label="Full name" autoComplete="name" value={values.name} error={errors.name} onChange={set("name")} />
          <Field id="line1" label="Address line 1" autoComplete="address-line1" value={values.line1} error={errors.line1} onChange={set("line1")} />
          <Field id="line2" label="Address line 2" autoComplete="address-line2" optional value={values.line2} error={errors.line2} onChange={set("line2")} />
          <Field id="town" label="Town or city" autoComplete="address-level2" value={values.town} error={errors.town} onChange={set("town")} />
          <Field id="postcode" label="Postcode" autoComplete="postal-code" autoCapitalize="characters" spellCheck={false}
            className={styles.short} value={values.postcode} error={errors.postcode} onChange={set("postcode")} />
          <div className={styles.field}>
            <span className={styles.label}>Country</span>
            <p>United Kingdom</p>
          </div>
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
            <b>{formatPrice(totalPence)}</b>
          </p>
          <button type="submit" className="btn block" disabled={submitting} aria-busy={submitting}>
            {submitting ? "Taking you to payment…" : `Pay ${formatPrice(totalPence)}`}
          </button>
          <p className={styles.sub}>
            You&rsquo;ll pay securely on the next page. {brand.returnsDays}-day returns. Sold by {brand.legalEntity}.
          </p>
          <PromotionTerms />
        </div>
      </form>

      <aside className={styles.summary} aria-label="Order summary">
        <h2 className={styles.summaryTitle}>Your order</h2>
        <ul className={styles.miniLines}>
          {lines.map((l) => (
            <li key={l.variantId}>
              <span>
                {l.product.title} <span className={styles.sub}>· {l.variant.title}{l.isGift ? " · Gift" : ""} · × {l.quantity}</span>
              </span>
              <span>{formatPrice(l.lineTotalPence)}</span>
            </li>
          ))}
        </ul>
        <Totals subtotalPence={subtotalPence} shippingPence={shippingPence} totalPence={totalPence} totalLabel="Total to pay" />
        <Link href="/cart" className={styles.linkBtn}>
          Edit bag
        </Link>
      </aside>
    </div>
  );
}
