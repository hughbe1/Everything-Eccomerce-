// Checkout input rules shared by the browser form and the API route.
// Pure functions only (no secrets, no server APIs), so both sides apply the same rules.
// The server always re-runs these; the browser copy only gives faster feedback.

export const MAX_QUANTITY_PER_LINE = 10;
export const MAX_LINES = 20;

export type CheckoutLineInput = { variantId: string; quantity: number; isGift?: boolean };

export type AddressInput = {
  name: string;
  line1: string;
  line2?: string;
  town: string;
  postcode: string;
};

export type CheckoutRequest = {
  email: string;
  address: AddressInput;
  marketingConsent?: boolean;
  lines: CheckoutLineInput[];
};

export type FieldName = "email" | "name" | "line1" | "line2" | "town" | "postcode";
export type FieldErrors = Partial<Record<FieldName, string>>;

// UK postcode shape (outward + inward code), plus the special GIR 0AA.
const UK_POSTCODE = /^(GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/;
// Jersey, Guernsey and the Isle of Man use UK-style postcodes but are not in the UK.
const CROWN_DEPENDENCIES = /^(JE|GY|IM)\d/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** "sw1a1aa" -> "SW1A 1AA". Returns the trimmed upper-case input if it does not look like a postcode. */
export function normalisePostcode(raw: string): string {
  const compact = raw.toUpperCase().replace(/\s+/g, "");
  if (compact.length < 5) return compact;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

export function postcodeError(raw: string): string | undefined {
  const pc = normalisePostcode(raw ?? "");
  if (!pc) return "Enter your postcode.";
  if (!UK_POSTCODE.test(pc)) return "Enter a UK postcode, like SW1A 1AA.";
  if (CROWN_DEPENDENCIES.test(pc)) {
    return "We can only deliver to UK addresses at the moment (not Jersey, Guernsey or the Isle of Man).";
  }
  return undefined;
}

function text(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** Field-level checks for contact and delivery details. Empty object means valid. */
export function validateContactAndAddress(input: {
  email: unknown;
  name: unknown;
  line1: unknown;
  line2?: unknown;
  town: unknown;
  postcode: unknown;
}): FieldErrors {
  const errors: FieldErrors = {};
  const email = text(input.email);
  if (!email) errors.email = "Enter your email address.";
  else if (email.length > 254 || !EMAIL.test(email)) errors.email = "Enter an email address like name@example.com.";

  const name = text(input.name);
  if (!name) errors.name = "Enter your full name.";
  else if (name.length > 100) errors.name = "Full name must be 100 characters or fewer.";

  const line1 = text(input.line1);
  if (!line1) errors.line1 = "Enter the first line of your address.";
  else if (line1.length > 100) errors.line1 = "Address line 1 must be 100 characters or fewer.";

  if (text(input.line2).length > 100) errors.line2 = "Address line 2 must be 100 characters or fewer.";

  const town = text(input.town);
  if (!town) errors.town = "Enter your town or city.";
  else if (town.length > 60) errors.town = "Town or city must be 60 characters or fewer.";

  const pcErr = postcodeError(text(input.postcode));
  if (pcErr) errors.postcode = pcErr;
  return errors;
}
