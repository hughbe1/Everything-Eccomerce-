export type BrandConfig = {
  id: string;
  salesChannel: string;
  pillar: "rest" | "movement" | "ritual";
  name: string;
  legalEntity: string;
  tagline: string;
  announcement: string;
  currency: "GBP";
  locale: string;
  shipping: {
    method: string;
    /** Display copy only: Medusa calculates the real charge. Keep in step with store/backend/data (D-022). */
    freeOverPence: number;
    flatPence: number;
    dispatchCutoffHour: number;
    dispatchDays: string;
    /** Royal Mail Tracked 48: delivery aim in working days after dispatch. */
    transitWorkingDays: number;
    /** Where we deliver (D-026). */
    area: string;
  };
  returnsDays: number;
  promotion: {
    enabled: boolean;
    short: string;
    /** Significant terms shown next to every CTA (CAP 8.17). `{start}`/`{end}` are filled from the dates below. */
    terms: string;
    /** ISO dates (YYYY-MM-DD) or null while the owner hasn't decided (content/README: PROMO_START / PROMO_END). */
    startsOn: string | null;
    endsOn: string | null;
    termsPath: string;
    /** ISO country codes whose orders get a roll (UK delivery addresses only; content/policies/roll-a-6-terms §3). */
    countries: string[];
  };
  offers: {
    /** D-024: a second pillowcase for £29 with each set. Medusa's automatic promotion sets the real price. */
    addonPillowcase: { enabled: boolean; pricePence: number; setHandle: string; pillowcaseHandle: string; promotionCode: string };
  };
  contact: { supportEmail: string | null };
};
