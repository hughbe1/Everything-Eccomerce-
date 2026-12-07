/**
 * TikTok Shop authorisation: exchange the seller's auth code for tokens, find the shop cipher,
 * store both in the database and refresh the access token before it expires.
 * Endpoints (auth.tiktok-shops.com/api/v2/token/get|refresh, GET /authorization/202309/shops)
 * from ecomphp/tiktokshop-php, checked 2026-12-06; re-verify in Partner Center.
 * Expiry fields (`access_token_expire_in`, `refresh_token_expire_in`) are unix timestamps.
 */
import type ChannelsModuleService from "../../service"
import type { TikTokShopConfig } from "../flags"
import { Fetch, TikTokShopApiError, TikTokShopClient } from "./client"

export const TOKEN_STATE = "tiktok_shop.auth"

export type StoredAuth = {
  access_token: string
  access_token_expire_in: number
  refresh_token: string
  refresh_token_expire_in: number
  shop_cipher?: string
  shop_id?: string
  shop_name?: string
  seller_name?: string
}

async function tokenCall(config: TikTokShopConfig, fetchImpl: Fetch, path: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ app_key: config.appKey, app_secret: config.appSecret, ...params })
  const res = await fetchImpl(`${config.authBase}${path}?${qs}`, { method: "GET" })
  const json = await res.json()
  if (json?.code !== 0) throw new TikTokShopApiError(json?.code ?? res.status, json?.message ?? "error", path)
  return json.data as StoredAuth
}

/** Seller clicked "Authorise": store tokens and the shop cipher. */
export async function exchangeAuthCode(service: ChannelsModuleService, config: TikTokShopConfig, code: string, fetchImpl: Fetch) {
  const tokens = await tokenCall(config, fetchImpl, "/api/v2/token/get", { auth_code: code, grant_type: "authorized_code" })
  const client = new TikTokShopClient({ ...config, accessToken: tokens.access_token, shopCipher: "" }, fetchImpl)
  const { shops = [] } = await client.call<{ shops?: { id: string; name?: string; region?: string; cipher: string }[] }>("GET", "authorization", "shops")
  const shop = shops.find((s) => s.region === "GB") ?? shops[0]
  const stored: StoredAuth = { ...tokens, shop_cipher: shop?.cipher, shop_id: shop?.id, shop_name: shop?.name }
  await service.setState(TOKEN_STATE, stored)
  return stored
}

/** Refresh when the access token has less than 2 days left. Returns true if refreshed. */
export async function refreshIfDue(service: ChannelsModuleService, config: TikTokShopConfig, fetchImpl: Fetch, nowMs = Date.now()) {
  const stored = await service.getState<StoredAuth>(TOKEN_STATE)
  const refreshToken = stored?.refresh_token || config.refreshToken
  if (!refreshToken) return false
  if (stored && stored.access_token_expire_in * 1000 - nowMs > 2 * 24 * 60 * 60 * 1000) return false
  const tokens = await tokenCall(config, fetchImpl, "/api/v2/token/refresh", { refresh_token: refreshToken, grant_type: "refresh_token" })
  await service.setState(TOKEN_STATE, { ...(stored ?? {}), ...tokens })
  return true
}

/** Config with the stored token and cipher filled in (env values win if set). */
export async function withStoredAuth(service: ChannelsModuleService, config: TikTokShopConfig): Promise<TikTokShopConfig> {
  if (config.accessToken && config.shopCipher) return config
  const stored = await service.getState<StoredAuth>(TOKEN_STATE)
  return { ...config, accessToken: config.accessToken || stored?.access_token || "", shopCipher: config.shopCipher || stored?.shop_cipher || "" }
}
