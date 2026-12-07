/**
 * TikTok Shop webhook (Partner Center → App → Webhooks). Off unless TIKTOK_SHOP_ENABLED=true and
 * credentials are set. Every call is signature-checked; the import itself is idempotent, so
 * TikTok's retries and the 15-minute catch-up job can never create a second order.
 * Type ids (ecomphp/tiktokshop-php, checked 2026-12-06): 1 order status, 2 reverse order (cancel/return),
 * 6 seller deauthorised, 7 authorisation about to expire, 12 return status.
 */
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CHANNELS_MODULE } from "../../../modules/channels"
import type ChannelsModuleService from "../../../modules/channels/service"
import { tiktokShopConfig } from "../../../modules/channels/lib/flags"
import { verifyWebhook } from "../../../modules/channels/lib/tiktok/client"
import { connector } from "../../../modules/channels/lib/tiktok/sync"

export const AUTHENTICATE = false

export const WEBHOOK_TYPES = { ORDER_STATUS: 1, REVERSE_ORDER: 2, DEAUTHORISED: 6, AUTH_EXPIRING: 7, RETURN_STATUS: 12 } as const

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const config = tiktokShopConfig()
  if (!config.enabled) return res.status(404).json({ message: "Not found" })

  const raw = (req as any).rawBody as Buffer | undefined
  if (!raw || !verifyWebhook(config.appKey, config.appSecret, raw, req.headers.authorization)) {
    return res.status(401).json({ message: "Bad signature" })
  }

  const event = JSON.parse(raw.toString("utf8")) as { type: number; data?: { order_id?: string } }
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const sync = connector(req.scope, { config })
  try {
    if (event.type === WEBHOOK_TYPES.ORDER_STATUS && event.data?.order_id) {
      const results = await sync.processOrderIds([event.data.order_id])
      return res.json({ ok: true, results })
    }
    if (event.type === WEBHOOK_TYPES.REVERSE_ORDER || event.type === WEBHOOK_TYPES.RETURN_STATUS) {
      // Cancellations show up as a CANCELLED order status; returns are mirrored from the search API.
      if (event.data?.order_id) await sync.processOrderIds([event.data.order_id])
      await sync.mirrorReturns()
      return res.json({ ok: true })
    }
    if (event.type === WEBHOOK_TYPES.DEAUTHORISED || event.type === WEBHOOK_TYPES.AUTH_EXPIRING) {
      await req.scope
        .resolve<ChannelsModuleService>(CHANNELS_MODULE)
        .alert("tiktok_shop", "authorisation", null, "TikTok Shop authorisation revoked or expiring: re-authorise the app and update TIKTOK_SHOP_ACCESS_TOKEN.")
    }
    return res.json({ ok: true, ignored: event.type })
  } catch (e: any) {
    // 500 makes TikTok retry; the catch-up job also picks the order up.
    logger.error(`[tiktok-shop] webhook failed: ${e.message}`)
    return res.status(500).json({ message: "Retry later" })
  }
}
