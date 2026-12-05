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
    // Royal Mail Tracked 48. Prices are our planned prices, not carrier rates (stores/sleep/products.md, 2026-12-04).
    method: "Royal Mail Tracked 48",
    freeOverPence: 3500,
    flatPence: 395,
    dispatchCutoffHour: 14,
    dispatchDays: "1–2 working days",
  },
  returnsDays: 14,
  promotion: {
    enabled: true,
    short: "Every order has a 1 in 6 chance of being free.",
    terms:
      "One random roll per paid order, made by our server after payment. A 6 refunds the price of your items within 3 working days (paid delivery isn’t refunded). UK residents 18+. Promoter: Quiet Space Ltd.",
  },
};
