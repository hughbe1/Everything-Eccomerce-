// Brand config for the Sleep store. Every brand value lives here, never in components.
// BRAND_NAME is a working name until the brand checks in stores/sleep/brand.md pass.
import type { BrandConfig } from "@/lib/brand-types";

export const sleep: BrandConfig = {
  id: "sleep",
  salesChannel: "sleep",
  pillar: "rest",
  name: process.env.NEXT_PUBLIC_BRAND_NAME ?? "Evenfall",
  legalEntity: "Quiet Space Ltd",
  tagline: "The evening ritual, upgraded",
  announcement:
    "Every order: a 1 in 6 chance it’s free · Free UK delivery over £35 · Gift-boxed as standard",
  currency: "GBP",
  locale: "en-GB",
  shipping: {
    // Royal Mail Tracked 48. Same numbers as store/backend/data/sleep-products.json (D-022, D-026); Medusa charges.
    method: "Royal Mail Tracked 48",
    freeOverPence: 3500,
    flatPence: 395,
    dispatchCutoffHour: 14,
    dispatchDays: "1–2 working days",
    transitWorkingDays: 2,
    area: "the UK, the Channel Islands and the Isle of Man",
  },
  returnsDays: 14,
  promotion: {
    enabled: true,
    short: "Every order has a 1 in 6 chance of being free.",
    // From content/policies/roll-a-6-terms.md "Summary" (A7), shortened only where it repeats `short`.
    terms:
      "After you pay, our server makes one random dice roll for your order. Roll a 6 and we refund the price of your items to your original payment method within 3 working days. Delivery charges you paid aren’t refunded. UK residents 18+, UK delivery addresses only (not the Channel Islands or Isle of Man). Orders paid on our own website only. One roll per paid order. Runs {start} to {end}. Promoter: Quiet Space Ltd.",
    startsOn: process.env.NEXT_PUBLIC_PROMO_START || null,
    endsOn: process.env.NEXT_PUBLIC_PROMO_END || null,
    termsPath: "/policies/roll-a-6-terms",
    countries: ["gb"],
  },
  offers: {
    addonPillowcase: {
      enabled: true,
      pricePence: 2900,
      setHandle: "silk-sleep-set",
      pillowcaseHandle: "silk-pillowcase",
      promotionCode: "SLEEP-ADDON-PILLOWCASE",
    },
  },
  contact: { supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || null },
};
