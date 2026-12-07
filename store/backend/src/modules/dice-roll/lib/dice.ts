/**
 * "Roll a 6, your order's free" (D-015): roll once per paid order, refund the item total on a 6.
 * Callers: the dice-* subscribers (order.placed, payment.captured, dice_roll.won), the store API
 * (rolls a paid, eligible order on first read if the subscriber hasn't yet) and the audit script.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { refundPaymentWorkflow } from "@medusajs/medusa/core-flows"
import { DICE_ROLL_MODULE } from ".."
import type DiceRollModuleService from "../service"
import { channelDiceSettings, Eligibility, orderEligibility } from "./eligibility"
import { DiceOrder, loadDiceOrder } from "./order-facts"
import { planRefund } from "./refund-plan"
import { rollDie, WINNING_FACE } from "./roll"

export const DICE_EVENTS = {
  WON: "dice_roll.won",
  REFUNDED: "dice_roll.refunded",
} as const

export type DiceRollRecord = {
  id: string
  order_id: string
  sales_channel_id: string | null
  roll: number
  won: boolean
  status: "no_win" | "refund_pending" | "refunded"
  currency_code: string
  refund_amount: number | null
  refund_id: string | null
  refunded_at: Date | null
  refund_attempts: number
  last_error: string | null
  forced: boolean
  created_at: Date
}

export type RollOutcome =
  | { rolled: true; created: boolean; record: DiceRollRecord }
  | { rolled: false; reason: Exclude<Eligibility, { eligible: true }>["reason"] | "order_not_found" }

function service(container: MedusaContainer) {
  return container.resolve<InstanceType<typeof DiceRollModuleService>>(DICE_ROLL_MODULE)
}

export async function findRoll(container: MedusaContainer, orderId: string): Promise<DiceRollRecord | null> {
  const [row] = await service(container).listDiceRolls({ order_id: orderId })
  return (row as unknown as DiceRollRecord) ?? null
}

async function emit(container: MedusaContainer, name: string, data: Record<string, unknown>) {
  try {
    await container.resolve(Modules.EVENT_BUS).emit({ name, data })
  } catch (e) {
    container.resolve(ContainerRegistrationKeys.LOGGER).warn(`[dice] could not emit ${name}: ${(e as Error).message}`)
  }
}

export function eligibilityFor(order: DiceOrder, env: NodeJS.ProcessEnv = process.env) {
  return orderEligibility(channelDiceSettings(order.channel_metadata), order, env)
}

/**
 * Rolls the order if it's eligible and has no roll yet. Safe to call any number of times from
 * anywhere: the unique order_id means only the first stored roll ever counts.
 */
export async function rollForOrder(container: MedusaContainer, orderId: string): Promise<RollOutcome> {
  const existing = await findRoll(container, orderId)
  if (existing) return { rolled: true, created: false, record: existing }

  const order = await loadDiceOrder(container, orderId)
  if (!order) return { rolled: false, reason: "order_not_found" }
  const eligibility = eligibilityFor(order)
  if (!eligibility.eligible) return { rolled: false, reason: eligibility.reason }

  const { roll, forced } = rollDie()
  const won = roll === WINNING_FACE
  let record: DiceRollRecord
  try {
    record = (await service(container).createDiceRolls({
      order_id: order.id,
      sales_channel_id: order.sales_channel_id,
      roll,
      won,
      status: won ? "refund_pending" : "no_win",
      currency_code: order.currency_code,
      refund_amount: won ? order.item_total : null,
      forced,
    })) as unknown as DiceRollRecord
  } catch (e) {
    // Lost a race with another caller: theirs was stored first, so theirs is the roll.
    const winner = await findRoll(container, orderId)
    if (winner) return { rolled: true, created: false, record: winner }
    throw e
  }

  container
    .resolve(ContainerRegistrationKeys.LOGGER)
    .info(`[dice] order ${order.id} rolled ${roll}${forced ? " (forced, test only)" : ""}${won ? ": WIN" : ""}`)
  if (won) await emit(container, DICE_EVENTS.WON, { id: record.id, order_id: order.id })
  return { rolled: true, created: true, record }
}

/** Idempotency key per roll and payment: a retry can never move money twice at the provider. */
export const refundKey = (rollId: string, paymentId: string) => `dice-roll:${rollId}:${paymentId}`

async function withLock<T>(container: MedusaContainer, key: string, job: () => Promise<T>): Promise<T> {
  let locking: any
  try {
    locking = container.resolve(Modules.LOCKING)
  } catch {
    return job() // no locking module (some test setups); idempotency keys still protect the refund
  }
  return locking.execute(key, job, { timeout: 60 })
}

/**
 * Refunds a winning roll's item total (delivery excluded) through Medusa's refund workflow,
 * which calls the original payment provider (Stripe or PayPal). Idempotent and retry-safe:
 * a lock stops two runs at once, and each provider call carries a fixed idempotency key.
 */
export async function refundWin(container: MedusaContainer, orderId: string): Promise<DiceRollRecord | null> {
  return withLock(container, `dice-refund:${orderId}`, async () => {
    const svc = service(container)
    const record = await findRoll(container, orderId)
    if (!record || !record.won || record.status === "refunded") return record

    try {
      const order = await loadDiceOrder(container, orderId)
      if (!order) throw new Error(`order ${orderId} not found`)
      const owed = Number(record.refund_amount ?? 0)
      const query = container.resolve(ContainerRegistrationKeys.QUERY)

      // Refunds already sent for this roll (e.g. a crash after the provider call, before our update).
      const keys = order.payments.map((p) => refundKey(record.id, p.id))
      const { data: done } = await query.graph({
        entity: "refund",
        fields: ["id", "amount", "payment_id", "idempotency_key"],
        filters: { idempotency_key: keys },
      })
      const paidSoFar = done.reduce((s: number, r: any) => s + Number(r.amount), 0)
      const donePayments = new Set(done.map((r: any) => r.payment_id))
      const parts = planRefund(
        owed - paidSoFar,
        order.payments.filter((p) => !donePayments.has(p.id))
      )

      const refundIds = done.map((r: any) => r.id as string)
      let refunded = paidSoFar
      for (const part of parts) {
        const idempotency_key = refundKey(record.id, part.payment_id)
        await refundPaymentWorkflow(container).run({
          input: {
            payment_id: part.payment_id,
            amount: part.amount,
            note: `Roll a 6 prize: dice roll ${record.id} (item total, delivery excluded)`,
            created_by: "dice-roll",
            idempotency_key,
          },
        })
        const { data: made } = await query.graph({
          entity: "refund",
          fields: ["id"],
          filters: { idempotency_key },
        })
        refundIds.push(...made.map((r: any) => r.id as string))
        refunded += part.amount
      }

      const updated = (await svc.updateDiceRolls({
        id: record.id,
        status: "refunded",
        refund_amount: Math.round(refunded * 100) / 100,
        refund_id: refundIds.join(",") || null,
        refunded_at: new Date(),
        refund_attempts: record.refund_attempts + 1,
        last_error: null,
      })) as unknown as DiceRollRecord
      await emit(container, DICE_EVENTS.REFUNDED, { id: record.id, order_id: orderId })
      return updated
    } catch (e) {
      await svc.updateDiceRolls({
        id: record.id,
        refund_attempts: record.refund_attempts + 1,
        last_error: String((e as Error)?.message ?? e).slice(0, 500),
      })
      throw e
    }
  })
}
