import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { OrderFacts } from "./eligibility"
import type { PaymentBalance } from "./refund-plan"

export type DiceOrder = OrderFacts & {
  id: string
  email: string | null
  currency_code: string
  sales_channel_id: string | null
  channel_metadata: Record<string, unknown> | null
  /** What the buyer paid for the items: after discounts, VAT included, delivery excluded. */
  item_total: number
  shipping_total: number
  payments: PaymentBalance[]
}

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v))

export async function loadDiceOrder(container: MedusaContainer, orderId: string): Promise<DiceOrder | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "email",
      "status",
      "currency_code",
      "created_at",
      "sales_channel_id",
      "sales_channel.metadata",
      "total",
      "item_total",
      "shipping_total",
      "shipping_address.country_code",
      "payment_collections.payments.id",
      "payment_collections.payments.captures.amount",
      "payment_collections.payments.refunds.amount",
    ],
    filters: { id: orderId },
  })
  const o: any = data[0]
  if (!o) return null
  const payments: PaymentBalance[] = (o.payment_collections ?? []).flatMap((pc: any) =>
    (pc?.payments ?? []).map((p: any) => ({
      id: p.id,
      captured: (p.captures ?? []).reduce((s: number, c: any) => s + num(c.amount), 0),
      refunded: (p.refunds ?? []).reduce((s: number, r: any) => s + num(r.amount), 0),
    }))
  )
  return {
    id: o.id,
    email: o.email ?? null,
    status: o.status,
    currency_code: o.currency_code,
    placed_at: new Date(o.created_at),
    sales_channel_id: o.sales_channel_id ?? null,
    channel_metadata: o.sales_channel?.metadata ?? null,
    total: num(o.total),
    item_total: num(o.item_total),
    shipping_total: num(o.shipping_total),
    captured: payments.reduce((s, p) => s + p.captured, 0),
    shipping_country: o.shipping_address?.country_code ?? null,
    payments,
  }
}

/** The order a payment belongs to (for the payment.captured event). */
export async function orderIdForPayment(container: MedusaContainer, paymentId: string): Promise<string | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "payment",
    fields: ["id", "payment_collection.order.id"],
    filters: { id: paymentId },
  })
  return (data[0] as any)?.payment_collection?.order?.id ?? null
}
