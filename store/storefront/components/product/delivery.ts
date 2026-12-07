// Delivery estimate for the product page. Pure functions, so they can be unit-tested and run on the client only.
// Dispatch cut-off and method come from brand.shipping; the cut-off is UK time whatever the shopper's time zone.
// Weekends and England & Wales bank holidays are skipped for dispatch and delivery. The copy still says
// "estimated": Royal Mail's aim is not a guarantee.

/**
 * England & Wales bank holidays (gov.uk/bank-holidays.json, checked 2026-12-07). We dispatch from England, and
 * Royal Mail doesn't deliver Tracked 48 on these days. Extend this list each year (gov.uk publishes ~2 years ahead).
 */
export const UK_BANK_HOLIDAYS = new Set([
  "2026-01-01", "2026-04-03", "2026-04-06", "2026-05-04", "2026-05-25", "2026-08-31", "2026-12-25", "2026-12-28",
  "2027-01-01", "2027-03-26", "2027-03-29", "2027-05-03", "2027-05-31", "2027-08-30", "2027-12-27", "2027-12-28",
  "2028-01-03", "2028-04-14", "2028-04-17", "2028-05-01", "2028-05-29", "2028-08-28", "2028-12-25", "2028-12-26",
  "2029-01-01", "2029-03-30", "2029-04-02", "2029-05-07", "2029-05-28", "2029-08-27", "2029-12-25", "2029-12-26",
]);

type DayInfo = { date: Date; hour: number };

/** Today's calendar date (as a UTC-midnight Date) and the current hour, both in UK time. */
function ukNow(now: Date): DayInfo {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { date: new Date(Date.UTC(get("year"), get("month") - 1, get("day"))), hour: get("hour") };
}

export const isWorkingDay = (d: Date) =>
  d.getUTCDay() !== 0 && d.getUTCDay() !== 6 && !UK_BANK_HOLIDAYS.has(d.toISOString().slice(0, 10));

function addWorkingDays(from: Date, n: number): Date {
  const d = new Date(from);
  while (n > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isWorkingDay(d)) n--;
  }
  return d;
}

export type DeliveryEstimate = { dispatchToday: boolean; arrival: Date };

export function estimateDelivery(now: Date, cutoffHour: number, transitWorkingDays = 2): DeliveryEstimate {
  const { date, hour } = ukNow(now);
  const dispatchToday = isWorkingDay(date) && hour < cutoffHour;
  const dispatch = dispatchToday ? date : addWorkingDays(date, 1);
  return { dispatchToday, arrival: addWorkingDays(dispatch, transitWorkingDays) };
}

/** "Tuesday 8 Dec" */
export function formatArrival(d: Date, locale: string): string {
  return d.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
}

/** 14 → "2pm" */
export function formatHour(h: number): string {
  return `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
}
