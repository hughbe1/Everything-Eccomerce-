import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { connector } from "../../modules/channels/lib/tiktok/sync"

/** When a TikTok Shop order ships in Medusa, send the tracking number to TikTok. */
export default async function tiktokShopTracking({ event, container }: SubscriberArgs<{ id: string }>) {
  const sync = connector(container)
  if (!sync.config.enabled) return
  await sync.pushTracking(event.data.id)
}

export const config: SubscriberConfig = { event: "shipment.created" }
