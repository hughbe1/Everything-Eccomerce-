import type { MedusaContainer } from "@medusajs/framework/types"
import { CHANNELS_MODULE } from "../../modules/channels"
import type ChannelsModuleService from "../../modules/channels/service"
import { sendPurchaseEvents } from "../../modules/channels/lib/conversions/send"
import { metaCapiConfig, tiktokEventsConfig } from "../../modules/channels/lib/flags"

/** Hourly: retry server Purchase events that failed in the last 3 days (Meta accepts events up to 7 days old). */
export default async function adEventsRetry(container: MedusaContainer) {
  if (!metaCapiConfig().enabled && !tiktokEventsConfig().enabled) return
  const service = container.resolve<ChannelsModuleService>(CHANNELS_MODULE)
  const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  const failed = await service.listConversionEvents({ state: ["failed", "sending"], created_at: { $gte: since } })
  for (const orderId of new Set(failed.map((e) => e.order_id))) await sendPurchaseEvents(container, orderId)
}

export const config = { name: "channels-ad-events-retry", schedule: "17 * * * *" }
