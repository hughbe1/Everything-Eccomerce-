import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { DICE_EVENTS, refundWin } from "../modules/dice-roll/lib/dice"

/** A roll of 6: refund the item total (delivery excluded) to the original payment method. */
export default async function diceRefundOnWin({ event, container }: SubscriberArgs<{ id: string; order_id: string }>) {
  try {
    await refundWin(container, event.data.order_id)
  } catch (e) {
    // Stays "refund_pending" with last_error set; `npm run dice:audit -- --retry` sends it again.
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`[dice] refund failed for order ${event.data.order_id}: ${(e as Error).message}`)
  }
}

export const config: SubscriberConfig = {
  event: DICE_EVENTS.WON,
}
