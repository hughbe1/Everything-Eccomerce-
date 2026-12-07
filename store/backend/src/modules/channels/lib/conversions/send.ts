/**
 * Sends the server Purchase for one order to Meta and TikTok (each only if switched on),
 * at most once per (order, platform), logged in the conversion_event table.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CHANNELS_MODULE } from "../.."
import type ChannelsModuleService from "../../service"
import type { Fetch } from "../tiktok/client"
import { metaCapiConfig, MetaCapiConfig, OWN_STORE_CHANNEL, tiktokEventsConfig, TikTokEventsConfig } from "../flags"
import { eligibility, metaPurchase, PurchaseOrder, tiktokPurchase } from "./events"

export const ORDER_FIELDS = [
  "id",
  "email",
  "customer_id",
  "currency_code",
  "total",
  "created_at",
  "metadata",
  "sales_channel.name",
  "shipping_address.*",
  "items.variant_sku",
  "items.title",
  "items.quantity",
  "items.unit_price",
]

export const TIKTOK_EVENTS_URL = "https://business-api.tiktok.com/open_api/v1.3/event/track/"

type Deps = { meta?: MetaCapiConfig; tiktok?: TikTokEventsConfig; fetch?: Fetch }

export async function sendPurchaseEvents(container: MedusaContainer, orderId: string, deps: Deps = {}) {
  const meta = deps.meta ?? metaCapiConfig()
  const tiktok = deps.tiktok ?? tiktokEventsConfig()
  if (!meta.enabled && !tiktok.enabled) return { skipped: "ad events are off" }
  const fetchImpl = deps.fetch ?? (globalThis.fetch as unknown as Fetch)

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const service = container.resolve<ChannelsModuleService>(CHANNELS_MODULE)
  const { data } = await query.graph({ entity: "order", fields: ORDER_FIELDS, filters: { id: orderId } })
  const order = data[0] as unknown as PurchaseOrder
  if (!order) return { skipped: "order not found" }

  const check = eligibility(order, OWN_STORE_CHANNEL)
  if (!check.send) return { skipped: check.reason } // nothing stored or sent without consent

  const results: Record<string, string> = {}
  const platforms: [string, boolean, () => Promise<{ ok: boolean; detail: string }>][] = [
    [
      "meta",
      meta.enabled,
      async () => {
        const body = { ...metaPurchase(order, check.eventId, check.context, { testEventCode: meta.testEventCode }), access_token: meta.accessToken }
        const res = await fetchImpl(`https://graph.facebook.com/${meta.apiVersion}/${meta.pixelId}/events`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        })
        const json = await res.json()
        return { ok: res.status === 200 && json?.events_received >= 1, detail: JSON.stringify(json).slice(0, 500) }
      },
    ],
    [
      "tiktok",
      tiktok.enabled,
      async () => {
        const body = tiktokPurchase(order, check.eventId, check.context, { pixelCode: tiktok.pixelCode, eventName: tiktok.eventName, testEventCode: tiktok.testEventCode })
        const res = await fetchImpl(TIKTOK_EVENTS_URL, {
          method: "POST",
          headers: { "content-type": "application/json", "Access-Token": tiktok.accessToken },
          body: JSON.stringify(body),
        })
        const json = await res.json()
        return { ok: res.status === 200 && json?.code === 0, detail: JSON.stringify(json).slice(0, 500) }
      },
    ],
  ]

  for (const [platform, enabled, send] of platforms) {
    if (!enabled) continue
    const [done] = await service.listConversionEvents({ order_id: order.id, platform })
    if (done?.state === "sent") {
      results[platform] = "already sent"
      continue
    }
    const row = done ?? (await service.createConversionEvents({ order_id: order.id, platform, event_id: check.eventId, state: "sending" }))
    try {
      const { ok, detail } = await send()
      await service.updateConversionEvents({ id: row.id, state: ok ? "sent" : "failed", detail })
      results[platform] = ok ? "sent" : "failed"
      if (!ok) logger.warn(`[ad-events] ${platform} Purchase for ${order.id} rejected: ${detail}`)
    } catch (e: any) {
      await service.updateConversionEvents({ id: row.id, state: "failed", detail: e.message })
      results[platform] = "failed"
      logger.warn(`[ad-events] ${platform} Purchase for ${order.id} failed: ${e.message}`)
    }
  }
  return results
}
