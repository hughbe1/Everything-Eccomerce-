import { brand } from "@/lib/brand";

/** Shipping cost in pence for a given item subtotal. UK only at launch. */
export function shippingFor(subtotalPence: number): number {
  if (subtotalPence === 0) return 0;
  return subtotalPence >= brand.shipping.freeOverPence ? 0 : brand.shipping.flatPence;
}
