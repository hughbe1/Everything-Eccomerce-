import type { MedusaContainer } from "@medusajs/framework/types"
import { connector } from "../../modules/channels/lib/tiktok/sync"

/** Catch-up import every 15 minutes (missed webhooks, held orders after a SKU fix) + returns/refunds. No-op while off. */
export default async function tiktokShopOrders(container: MedusaContainer) {
  const sync = connector(container)
  if (!sync.config.enabled) return
  await sync.importOrders()
  await sync.mirrorReturns()
}

export const config = { name: "channels-tiktok-shop-orders", schedule: "*/15 * * * *" }
