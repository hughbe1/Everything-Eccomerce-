import type { MedusaContainer } from "@medusajs/framework/types"
import { connector } from "../../modules/channels/lib/tiktok/sync"

/** Daily: match listings by SKU, push store prices, alert for products not listed yet. No-op while off. */
export default async function tiktokShopListings(container: MedusaContainer) {
  const sync = connector(container)
  if (!sync.config.pushListings) return
  await sync.syncListings()
}

export const config = { name: "channels-tiktok-shop-listings", schedule: "30 5 * * *" }
