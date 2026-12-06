// Delivery estimate for the product page. Pure functions, so they can be unit-tested and run on the client only.
// Dispatch cut-off and method come from brand.shipping; the cut-off is UK time whatever the shopper's time zone.
// UK bank holidays are not handled yet, which is why the copy always says "estimated".

/** Royal Mail Tracked 48 aims to deliver within 2 working days of dispatch (royalmail.com, checked 2026-12-05). */
export const TRANSIT_WORKING_DAYS = 2;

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

const isWorkingDay = (d: Date) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6;

function addWorkingDays(from: Date, n: number): Date {
  const d = new Date(from);
  while (n > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isWorkingDay(d)) n--;
  }
  return d;
}

export type DeliveryEstimate = { dispatchToday: boolean; arrival: Date };

export function estimateDelivery(now: Date, cutoffHour: number): DeliveryEstimate {
  const { date, hour } = ukNow(now);
  const dispatchToday = isWorkingDay(date) && hour < cutoffHour;
  const dispatch = dispatchToday ? date : addWorkingDays(date, 1);
  return { dispatchToday, arrival: addWorkingDays(dispatch, TRANSIT_WORKING_DAYS) };
}

/** "Tuesday 8 Dec" */
export function formatArrival(d: Date, locale: string): string {
  return d.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
}

/** 14 → "2pm" */
export function formatHour(h: number): string {
  return `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
}
