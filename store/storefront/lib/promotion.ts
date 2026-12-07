import { brand } from "@/lib/brand";

function ukDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(brand.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Significant promotion terms with the dates filled in. Undecided dates read "dates to be confirmed". */
export function promotionTerms(): string {
  const { terms, startsOn, endsOn } = brand.promotion;
  if (!startsOn || !endsOn) return terms.replace("Runs {start} to {end}.", "Start and end dates to be confirmed.");
  return terms.replace("{start}", ukDate(startsOn)).replace("{end}", ukDate(endsOn));
}

export { ukDate };
