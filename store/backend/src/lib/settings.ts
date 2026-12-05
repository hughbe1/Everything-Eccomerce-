/**
 * Business switches in one place. Each has a safe default and an env override,
 * so the owner can flip them per environment without touching code.
 */

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase())
}

/** Brand token. Swap the brand name here (or via env) and nowhere else. */
export const BRAND_NAME = process.env.BRAND_NAME || "Evenfall"

/** Trading entity behind every brand. */
export const COMPANY_NAME = process.env.COMPANY_NAME || "Quiet Space Ltd"

/**
 * VAT switch. Quiet Space Ltd is not VAT-registered at launch, so UK sales carry
 * a 0% rate. Prices are always stored VAT-inclusive, so flipping this to true
 * keeps shelf prices the same and starts reporting 20% VAT inside them.
 * After changing it run `npm run settings:apply`.
 */
export const VAT_REGISTERED = bool(process.env.VAT_REGISTERED, false)

export const UK_VAT_STANDARD_RATE = 20 // % (gov.uk VAT rates, checked 2026-12-05)

/** Countries inside the UK VAT area. Jersey and Guernsey are outside it (exports). */
export const UK_VAT_AREA = ["gb", "im"]

/**
 * Default tax rate for a delivery country. Not registered: 0% everywhere.
 * Registered: 20% for GB and the Isle of Man; 0% for Jersey and Guernsey,
 * which are outside the UK VAT area (gov.uk VAT Notice 703, checked 2026-12-05;
 * confirm with the accountant before registering).
 */
export function taxRateFor(country: string) {
  if (!VAT_REGISTERED) return { name: "No VAT (seller not VAT-registered)", code: "NO-VAT", rate: 0 }
  if (UK_VAT_AREA.includes(country)) return { name: "UK VAT standard rate", code: "GB-VAT-20", rate: UK_VAT_STANDARD_RATE }
  return { name: "Outside UK VAT area (export)", code: "EXPORT-0", rate: 0 }
}

/** Names used by the seed and by other agents (storefront, payments, data). */
export const SALES_CHANNELS = [
  { name: "sleep", description: "Sleep store (pillar: rest)", is_disabled: false },
  { name: "studio", description: "Studio store, pilates/barre (pillar: movement). Placeholder", is_disabled: true },
  { name: "ritual", description: "Ritual store, daily wellness (pillar: ritual). Placeholder", is_disabled: true },
] as const
// Marketplace channels per store (e.g. sleep-tiktok-shop) live in each store's data file.

export const PILLAR_TAGS = ["pillar:rest", "pillar:movement", "pillar:ritual"] as const

export const REGION_NAME = "United Kingdom"
export const STOCK_LOCATION_NAME = "UK warehouse"
export const SHIPPING_PROFILE_NAME = "Default Shipping Profile"
export const B2B_CUSTOMER_GROUP = "B2B: studios"
export const B2B_PRICE_LIST = "Studio trade prices (stub)"

/** Stripe test-mode guard: live keys are refused until the owner decides to go live. */
export function stripeConfig() {
  const apiKey = process.env.STRIPE_API_KEY
  if (!apiKey) return null
  if (!apiKey.startsWith("sk_test_") && !bool(process.env.STRIPE_ALLOW_LIVE, false)) {
    throw new Error(
      "STRIPE_API_KEY is not a test key (sk_test_...). Live keys are blocked until STRIPE_ALLOW_LIVE=true is set on purpose."
    )
  }
  return {
    apiKey,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
    capture: true,
    automaticPaymentMethods: true,
  }
}
