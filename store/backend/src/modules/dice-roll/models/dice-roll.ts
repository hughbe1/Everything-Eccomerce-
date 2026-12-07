import { model } from "@medusajs/framework/utils"

/**
 * One row per rolled order. `order_id` is unique, so an order can never be rolled twice,
 * even if the subscribers and the thank-you page race each other.
 * Kept for 2 years (roll-a-6 terms §9).
 */
export const DiceRoll = model.define("dice_roll", {
  id: model.id({ prefix: "dice" }).primaryKey(),
  order_id: model.text().unique(),
  sales_channel_id: model.text().nullable(),
  roll: model.number(),
  won: model.boolean(),
  /** no_win · refund_pending (a 6, refund not sent yet or failed and will be retried) · refunded */
  status: model.enum(["no_win", "refund_pending", "refunded"]),
  currency_code: model.text(),
  /** Item total to refund (major units, e.g. 59 = £59). Excludes delivery. Null when not won. */
  refund_amount: model.bigNumber().nullable(),
  /** Medusa refund id(s), comma-separated when an order had more than one payment. */
  refund_id: model.text().nullable(),
  refunded_at: model.dateTime().nullable(),
  refund_attempts: model.number().default(0),
  last_error: model.text().nullable(),
  /** True when DICE_FORCE_ROLL set the number (tests only; impossible in production). */
  forced: model.boolean().default(false),
})
