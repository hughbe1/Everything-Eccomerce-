// Checkout input rules shared by the browser form and the API route.
// Pure functions only (no secrets, no server APIs), so both sides apply the same rules.
// The server always re-runs these; the browser copy only gives faster feedback.

export const MAX_QUANTITY_PER_LINE = 10;

export type AddressInput = {
  name: string;
  line1: string;
  line2?: string;
  town: string;
  postcode: string;
};

export type FieldName = "email" | "name" | "line1" | "line2" | "town" | "postcode";
export type FieldErrors = Partial<Record<FieldName, string>>;

// UK postcode shape (outward + inward code), plus the special GIR 0AA.
const UK_POSTCODE = /^(GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/;
// Jersey, Guernsey and the Isle of Man use UK-style postcodes. We deliver there (D-026); the backend has a
// delivery zone for each, keyed by these ISO country codes.
const CROWN_DEPENDENCIES: [RegExp, string, string][] = [
  [/^JE\d/, "je", "Jersey"],
  [/^GY\d/, "gg", "Guernsey"],
  [/^IM\d/, "im", "Isle of Man"],
];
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
  return undefined;
}

/** ISO country code and name for a valid postcode: gb, or je / gg / im for the Crown Dependencies. */
export function countryForPostcode(raw: string): { code: string; name: string } {
  const pc = normalisePostcode(raw ?? "");
  for (const [re, code, name] of CROWN_DEPENDENCIES) if (re.test(pc)) return { code, name };
  return { code: "gb", name: "United Kingdom" };
}

/** The dice roll covers UK delivery addresses only; island orders are excluded (content/policies/roll-a-6-terms). */
export const DICE_COUNTRIES = ["gb"];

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
