import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { rollForOrder } from "../modules/dice-roll/lib/dice"
import { orderIdForPayment } from "../modules/dice-roll/lib/order-facts"

/**
 * Rolls the dice once an order is paid. Stripe captures at checkout (capture: true), so
 * order.placed already sees a captured payment. payment.captured covers providers that
 * capture later (e.g. PayPal set to "authorize"). Both may fire: the roll is stored once.
 */
export default async function diceRollOnPayment({ event, container }: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    const orderId =
      event.name === "payment.captured" ? await orderIdForPayment(container, event.data.id) : event.data.id
    if (!orderId) return
    const outcome = await rollForOrder(container, orderId)
    if (!outcome.rolled && outcome.reason !== "not_paid") {
      logger.debug?.(`[dice] order ${orderId} not rolled: ${outcome.reason}`)
    }
  } catch (e) {
    // Never break checkout. The thank-you page read and `npm run dice:audit` retry missed rolls.
    logger.error(`[dice] roll failed for ${event.name} ${event.data.id}: ${(e as Error).message}`)
  }
}

export const config: SubscriberConfig = {
  event: ["order.placed", "payment.captured"],
}
