/**
 * TikTok Shop authorisation callback: set this URL as the app's redirect URL in Partner Center.
 * The seller authorises the app, TikTok redirects here with ?code=..., and we store the tokens
 * and shop cipher (refreshed daily by jobs/channels/tiktok-shop-token). Off unless TikTok Shop is on.
 */
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CHANNELS_MODULE } from "../../../../modules/channels"
import type ChannelsModuleService from "../../../../modules/channels/service"
import { tiktokShopConfig } from "../../../../modules/channels/lib/flags"
import { exchangeAuthCode } from "../../../../modules/channels/lib/tiktok/auth"
import type { Fetch } from "../../../../modules/channels/lib/tiktok/client"

export const AUTHENTICATE = false

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const config = tiktokShopConfig()
  if (!config.enabled) return res.status(404).json({ message: "Not found" })
  if (config.authState && req.query.state !== config.authState) return res.status(401).json({ message: "Bad state" })
  const code = typeof req.query.code === "string" ? req.query.code : ""
  if (!code) return res.status(400).json({ message: "Missing code" })

  try {
    const service = req.scope.resolve<ChannelsModuleService>(CHANNELS_MODULE)
    const auth = await exchangeAuthCode(service, config, code, globalThis.fetch as unknown as Fetch)
    // Never echo tokens back.
    return res.json({ ok: true, shop: auth.shop_name ?? auth.shop_id ?? null, message: "TikTok Shop connected. You can close this page." })
  } catch (e: any) {
    return res.status(502).json({ ok: false, message: `TikTok Shop authorisation failed: ${e.message}` })
  }
}
