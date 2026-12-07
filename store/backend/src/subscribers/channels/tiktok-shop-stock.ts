import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { connector } from "../../modules/channels/lib/tiktok/sync"

/** Own-store orders and cancellations change shared stock: push it to TikTok straight away. */
export default async function tiktokShopStockOnOrder({ container }: SubscriberArgs<{ id: string }>) {
  const sync = connector(container)
  if (!sync.config.pushStock) return
  await sync.pushStock()
}

export const config: SubscriberConfig = { event: ["order.placed", "order.canceled"] }
