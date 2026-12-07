/**
 * npm run dice:audit            → summary: orders, rolls, wins, win rate vs 1/6, wins not yet refunded
 * npm run dice:audit -- --retry → also re-sends refunds for unpaid wins (safe: idempotent)
 */
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { DICE_ROLL_MODULE } from ".."
import { refundWin } from "../lib/dice"
import { AuditRow, summarise } from "../lib/audit"

export default async function diceAudit({ container, args }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const dice: any = container.resolve(DICE_ROLL_MODULE)

  const { metadata } = await query.graph({ entity: "order", fields: ["id"], pagination: { take: 1, skip: 0 } })
  const rows = (await dice.listDiceRolls({}, { take: null })) as (AuditRow & {
    order_id: string
    created_at: Date
    last_error: string | null
    refund_attempts: number
  })[]
  const s = summarise(metadata?.count ?? 0, rows)

  const pct = (x: number | null) => (x === null ? "n/a" : `${(x * 100).toFixed(1)}%`)
  logger.info(
    [
      "Roll a 6: audit",
      `  Orders (all channels): ${s.orders}`,
      `  Rolls:                 ${s.rolls}${s.forced_rolls ? ` (${s.forced_rolls} forced test rolls excluded below)` : ""}`,
      `  Wins (6s):             ${s.wins}`,
      `  Win rate:              ${pct(s.win_rate)} (expected ${pct(s.expected_rate)}, z = ${s.z_score?.toFixed(2) ?? "n/a"})`,
      `  Faces 1-6:             ${Object.values(s.faces).join(" / ")}`,
      `  Refunded:              ${s.refunded} wins, £${s.refunded_amount.toFixed(2)}`,
      `  Wins NOT yet refunded: ${s.unpaid_wins}`,
    ].join("\n")
  )

  const unpaid = rows.filter((r) => r.won && r.status !== "refunded")
  for (const r of unpaid) {
    logger.warn(`  unpaid win: order ${r.order_id}, rolled ${new Date(r.created_at).toISOString()}, attempts ${r.refund_attempts}, last error: ${r.last_error ?? "none"}`)
  }
  if (s.z_score !== null && Math.abs(s.z_score) > 3) logger.warn("  Win rate is more than 3 standard deviations from 1 in 6: check the roll code.")

  if (args?.includes("--retry") && unpaid.length) {
    for (const r of unpaid) {
      try {
        const done = await refundWin(container, r.order_id)
        logger.info(`  retried order ${r.order_id}: ${done?.status}`)
      } catch (e) {
        logger.error(`  retry failed for order ${r.order_id}: ${(e as Error).message}`)
      }
    }
  }
}
