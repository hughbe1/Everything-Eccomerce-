/** Splits a refund across an order's payments without refunding more than any payment still holds. */
export type PaymentBalance = { id: string; captured: number; refunded: number }
export type RefundPart = { payment_id: string; amount: number }

const round2 = (n: number) => Math.round(n * 100) / 100

export function planRefund(amount: number, payments: PaymentBalance[]): RefundPart[] {
  let left = round2(amount)
  const parts: RefundPart[] = []
  for (const p of payments) {
    if (left <= 0) break
    const available = round2(p.captured - p.refunded)
    if (available <= 0) continue
    const take = Math.min(left, available)
    parts.push({ payment_id: p.id, amount: take })
    left = round2(left - take)
  }
  return parts
}

/** Major units (59.5) to pence (5950), for the storefront. */
export function toPence(amount: number | null | undefined): number | null {
  if (amount === null || amount === undefined) return null
  return Math.round(Number(amount) * 100)
}
