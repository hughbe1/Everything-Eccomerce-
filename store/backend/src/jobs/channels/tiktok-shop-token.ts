import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CHANNELS_MODULE } from "../../modules/channels"
import type ChannelsModuleService from "../../modules/channels/service"
import { tiktokShopConfig } from "../../modules/channels/lib/flags"
import { refreshIfDue } from "../../modules/channels/lib/tiktok/auth"
import type { Fetch } from "../../modules/channels/lib/tiktok/client"

/** Daily: refresh the TikTok Shop access token when it has under 2 days left. No-op while off. */
export default async function tiktokShopToken(container: MedusaContainer) {
  const config = tiktokShopConfig()
  if (!config.enabled) return
  const service = container.resolve<ChannelsModuleService>(CHANNELS_MODULE)
  try {
    await refreshIfDue(service, config, globalThis.fetch as unknown as Fetch)
  } catch (e: any) {
    container.resolve(ContainerRegistrationKeys.LOGGER).warn(`[tiktok-shop] token refresh failed: ${e.message}`)
    await service.alert("tiktok_shop", "authorisation", null, `Token refresh failed (${e.message}). Re-authorise the app in TikTok Shop.`)
  }
}

export const config = { name: "channels-tiktok-shop-token", schedule: "45 3 * * *" }
