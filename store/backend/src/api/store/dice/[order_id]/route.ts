import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { timingSafeEqual } from "node:crypto"
import { findRoll, rollForOrder } from "../../../../modules/dice-roll/lib/dice"
import { loadDiceOrder } from "../../../../modules/dice-roll/lib/order-facts"
import { toPence } from "../../../../modules/dice-roll/lib/refund-plan"

/**
 * GET /store/dice/:order_id
 * Returns the order's dice roll to its buyer only. Proof of ownership: the order's email in the
 * `x-order-email` header (preferred: keeps it out of access logs) or `?email=`. The publishable
 * key must belong to the order's sales channel. Any mismatch looks exactly like an unknown order.
 *
 * 200 { order_id, roll, won, created_at, refund_amount (pence | null), status }
 * 404 { type: "not_found", code: "not_found" | "not_rolled", reason?, message }
 *     not_rolled = the order is the buyer's but gets no roll (promo off, outside dates, not paid yet,
 *     non-UK delivery address). reason "not_paid" is worth one retry a few seconds later.
 */

function sameEmail(a: string, b: string) {
  const x = Buffer.from(a.trim().toLowerCase())
  const y = Buffer.from(b.trim().toLowerCase())
  return x.length === y.length && timingSafeEqual(x, y)
}

function notFound(res: MedusaResponse) {
  res.status(404).json({ type: "not_found", code: "not_found", message: "Order not found" })
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  const orderId = req.params.order_id
  const header = req.headers["x-order-email"]
  const email = (Array.isArray(header) ? header[0] : header) || (req.query.email as string | undefined) || ""
  if (!orderId || !email) return notFound(res)

  const order = await loadDiceOrder(req.scope, orderId)
  if (!order || !order.email || !sameEmail(order.email, email)) return notFound(res)
  const channels: string[] = (req as any).publishable_key_context?.sales_channel_ids ?? []
  if (!order.sales_channel_id || !channels.includes(order.sales_channel_id)) return notFound(res)

  // Normally the subscriber has rolled already; if not (event delay or failure), roll now. Still one roll.
  let record = await findRoll(req.scope, orderId)
  if (!record) {
    const outcome = await rollForOrder(req.scope, orderId)
    if (!outcome.rolled) {
      return res.status(404).json({
        type: "not_found",
        code: "not_rolled",
        reason: outcome.reason,
        message: "This order has no dice roll",
      })
    }
    record = outcome.record
  }

  res.json({
    order_id: record.order_id,
    roll: record.roll,
    won: record.won,
    created_at: new Date(record.created_at).toISOString(),
    refund_amount: record.won ? toPence(Number(record.refund_amount)) : null,
    status: record.status,
  })
}
