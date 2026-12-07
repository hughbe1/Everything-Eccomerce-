/**
 * Channel switches. Every channel is OFF unless its flag is "true" AND its
 * credentials are present, so the code "waits to be connected" (D-028).
 * Names only live in .env.example; values go in the hosting dashboard.
 */

type Env = Record<string, string | undefined>

function on(value: string | undefined): boolean {
  return ["1", "true", "yes", "on"].includes((value ?? "").trim().toLowerCase())
}

/** The store's own sales channel (feeds and ad events) and its TikTok Shop channel. */
export const OWN_STORE_CHANNEL = "sleep"
export const TIKTOK_SHOP_CHANNEL = "sleep-tiktok-shop"

export type FeedConfig = { enabled: boolean; token: string | null; storefrontUrl: string; channel: string }

export function feedConfig(env: Env = process.env): FeedConfig {
  return {
    enabled: on(env.FEEDS_ENABLED),
    token: env.FEED_TOKEN?.trim() || null,
    storefrontUrl: (env.STOREFRONT_URL || "http://localhost:3000").replace(/\/$/, ""),
    channel: env.FEED_SALES_CHANNEL || OWN_STORE_CHANNEL,
  }
}

/**
 * TikTok Shop is on when the flag and the app key + secret are set. The shop's access token and
 * shop cipher come from env (TIKTOK_SHOP_ACCESS_TOKEN / _SHOP_CIPHER) or, preferably, from the
 * authorisation callback, which stores and refreshes them in the database (lib/tiktok/auth.ts).
 */
export type TikTokShopConfig = {
  enabled: boolean
  appKey: string
  appSecret: string
  accessToken: string
  refreshToken: string
  shopCipher: string
  apiBase: string
  authBase: string
  apiVersion: string
  shippingProviderId: string
  channel: string
  /** Push listings and stock. Separate from order import so stock can be pushed before orders flow. */
  pushListings: boolean
  pushStock: boolean
  missing: string[]
  /** Optional CSRF guard for the authorisation callback (/hooks/tiktok-shop/auth?state=...). */
  authState: string
}

export function tiktokShopConfig(env: Env = process.env): TikTokShopConfig {
  const required = {
    TIKTOK_SHOP_APP_KEY: env.TIKTOK_SHOP_APP_KEY,
    TIKTOK_SHOP_APP_SECRET: env.TIKTOK_SHOP_APP_SECRET,
  }
  const missing = Object.entries(required)
    .filter(([, v]) => !v)
    .map(([k]) => k)
  const enabled = on(env.TIKTOK_SHOP_ENABLED) && missing.length === 0
  return {
    enabled,
    appKey: env.TIKTOK_SHOP_APP_KEY ?? "",
    appSecret: env.TIKTOK_SHOP_APP_SECRET ?? "",
    accessToken: env.TIKTOK_SHOP_ACCESS_TOKEN ?? "",
    refreshToken: env.TIKTOK_SHOP_REFRESH_TOKEN ?? "",
    shopCipher: env.TIKTOK_SHOP_SHOP_CIPHER ?? "",
    apiBase: env.TIKTOK_SHOP_API_BASE || "https://open-api.tiktokglobalshop.com",
    authBase: "https://auth.tiktok-shops.com",
    apiVersion: env.TIKTOK_SHOP_API_VERSION || "202309",
    shippingProviderId: env.TIKTOK_SHOP_SHIPPING_PROVIDER_ID ?? "",
    channel: TIKTOK_SHOP_CHANNEL,
    pushListings: enabled && on(env.TIKTOK_SHOP_PUSH_LISTINGS),
    pushStock: enabled && on(env.TIKTOK_SHOP_PUSH_STOCK),
    missing,
    authState: env.TIKTOK_SHOP_AUTH_STATE ?? "",
  }
}

export type MetaCapiConfig = { enabled: boolean; pixelId: string; accessToken: string; apiVersion: string; testEventCode: string | null }

export function metaCapiConfig(env: Env = process.env): MetaCapiConfig {
  const pixelId = env.META_PIXEL_ID ?? ""
  const accessToken = env.META_CAPI_ACCESS_TOKEN ?? ""
  return {
    enabled: on(env.META_CAPI_ENABLED) && !!pixelId && !!accessToken,
    pixelId,
    accessToken,
    // Graph API version: re-verify at developers.facebook.com/docs/graph-api/changelog before go-live.
    apiVersion: env.META_GRAPH_API_VERSION || "v24.0",
    testEventCode: env.META_CAPI_TEST_EVENT_CODE || null,
  }
}

export type TikTokEventsConfig = { enabled: boolean; pixelCode: string; accessToken: string; eventName: string; testEventCode: string | null }

export function tiktokEventsConfig(env: Env = process.env): TikTokEventsConfig {
  const pixelCode = env.TIKTOK_PIXEL_CODE ?? ""
  const accessToken = env.TIKTOK_EVENTS_ACCESS_TOKEN ?? ""
  return {
    enabled: on(env.TIKTOK_EVENTS_ENABLED) && !!pixelCode && !!accessToken,
    pixelCode,
    accessToken,
    // Must equal the event name the browser pixel fires, or the two won't de-duplicate.
    eventName: env.TIKTOK_PURCHASE_EVENT || "Purchase",
    testEventCode: env.TIKTOK_EVENTS_TEST_CODE || null,
  }
}
