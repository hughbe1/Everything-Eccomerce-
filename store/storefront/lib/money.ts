import { brand } from "@/lib/brand";

/** All prices are integer pence. */
export function formatPrice(pence: number): string {
  const whole = pence % 100 === 0;
  return new Intl.NumberFormat(brand.locale, {
    style: "currency",
    currency: brand.currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(pence / 100);
}
