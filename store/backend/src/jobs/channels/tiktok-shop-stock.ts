import type { MedusaContainer } from "@medusajs/framework/types"
import { connector } from "../../modules/channels/lib/tiktok/sync"

/** Push changed stock levels to TikTok every 15 minutes, and everything once a night. No-op while off. */
export default async function tiktokShopStock(container: MedusaContainer) {
  const sync = connector(container)
  if (!sync.config.pushStock) return
  const nightly = new Date().getUTCHours() === 2 && new Date().getUTCMinutes() < 15
  await sync.pushStock(nightly)
}

export const config = { name: "channels-tiktok-shop-stock", schedule: "*/15 * * * *" }
