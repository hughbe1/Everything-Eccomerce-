import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { sendPurchaseEvents } from "../../modules/channels/lib/conversions/send"

/**
 * Server-side Purchase to Meta (Conversions API) and TikTok (Events API) when an own-store order is
 * placed, only with the shopper's ad consent and the browser's event_id (de-duplicated against the pixel).
 * Off unless META_CAPI_ENABLED / TIKTOK_EVENTS_ENABLED and their credentials are set.
 */
export default async function adPurchaseEvents({ event, container }: SubscriberArgs<{ id: string }>) {
  await sendPurchaseEvents(container, event.data.id)
}

export const config: SubscriberConfig = { event: "order.placed" }
