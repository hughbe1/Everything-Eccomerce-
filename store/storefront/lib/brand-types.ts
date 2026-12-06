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
    freeOverPence: number;
    flatPence: number;
    dispatchCutoffHour: number;
    dispatchDays: string;
  };
  returnsDays: number;
  promotion: { enabled: boolean; short: string; terms: string };
};
