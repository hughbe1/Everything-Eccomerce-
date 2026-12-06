// Every brand value lives here so the brand name can be swapped in one place (HANDOVER rule 7).
// Values mirror store/storefront/brands/sleep.ts; this app is separate so it copies rather than imports.

export const config = {
  storeId: process.env.NEXT_PUBLIC_STORE_ID || "sleep",
  pillar: "rest",
  brandName: process.env.NEXT_PUBLIC_BRAND_NAME || "Evenfall",
  legalEntity: "Quiet Space Ltd",
  tagline: "The evening ritual, upgraded",
  // Launch date decided: Tue 5 Jan 2027 (D-025).
  launchDate: "Tuesday 5 January 2027",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/$/, ""),
  privacyUrl: process.env.NEXT_PUBLIC_PRIVACY_URL || "/privacy",
} as const;

/** The exact consent sentence shown next to the checkbox (wording from marketing/email/00-README), stored verbatim. */
export const consentText =
  `Yes, email me about ${config.brandName}'s launch, new products and offers. ` +
  `${config.brandName} is run by ${config.legalEntity}. I can unsubscribe at any time.`;
