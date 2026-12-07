/**
 * TikTok Shop Partner API client (API version 202309; host open-api.tiktokglobalshop.com).
 *
 * Source, checked 2026-12-06/07: the official docs (partner.tiktokshop.com/docv2) render only with
 * JavaScript and could not be read from here. Signing, auth, webhook check and endpoint paths
 * follow the maintained open-source client ecomphp/tiktokshop-php (master, which cites
 * partner.tiktokshop.com/doc/page/274638 for signing), cross-checked with Hookdeck's TikTok Shop
 * webhook guide. Re-verify against Partner Center before go-live (handover/notes/channels.md §2).
 *
 * Tests never call the live API: pass a fake `fetch`.
 */
import { createHmac, timingSafeEqual } from "crypto"
import type { TikTokShopConfig } from "../flags"

export type Fetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{
  status: number
  json(): Promise<any>
}>

/**
 * Request signature:
 * 1. query params except `sign` and `access_token`, sorted by key, joined as {key}{value}
 * 2. prefixed with the request path
 * 3. JSON body appended (non-GET, non-multipart)
 * 4. wrapped with app_secret on both sides, then HMAC-SHA256 (key = app_secret), hex.
 */
export function signRequest(path: string, query: Record<string, string>, body: string, appSecret: string): string {
  const params = Object.keys(query)
    .filter((k) => k !== "sign" && k !== "access_token" && k !== "x-tts-access-token")
    .sort()
    .map((k) => `${k}${query[k]}`)
    .join("")
  const base = `${appSecret}${path}${params}${body}${appSecret}`
  return createHmac("sha256", appSecret).update(base).digest("hex")
}

/** Webhook check: Authorization header = hex HMAC-SHA256(app_key + raw body, key = app_secret). */
export function verifyWebhook(appKey: string, appSecret: string, rawBody: string | Buffer, signature: string | undefined): boolean {
  if (!signature || !appKey || !appSecret) return false
  const expected = createHmac("sha256", appSecret).update(appKey).update(rawBody).digest("hex")
  const a = Buffer.from(expected)
  const b = Buffer.from(signature.trim())
  return a.length === b.length && timingSafeEqual(a, b)
}

export class TikTokShopApiError extends Error {
  constructor(public code: number, message: string, public path: string) {
    super(`TikTok Shop ${path}: ${code} ${message}`)
  }
}

// ---------- Response shapes we read (subset of the 202309 schema) ----------

export type TikTokLineItem = {
  id: string
  sku_id?: string
  product_id?: string
  seller_sku?: string
  product_name?: string
  sku_name?: string
  original_price?: string
  sale_price?: string
  seller_discount?: string
  platform_discount?: string
  currency?: string
  display_status?: string
}

export type TikTokAddress = {
  name?: string
  first_name?: string
  last_name?: string
  phone_number?: string
  address_line1?: string
  address_line2?: string
  address_line3?: string
  address_line4?: string
  postal_code?: string
  region_code?: string
  district_info?: { address_level_name?: string; address_name?: string }[]
}

export type TikTokOrder = {
  id: string
  status: string
  create_time?: number
  update_time?: number
  buyer_email?: string
  buyer_message?: string
  payment?: {
    currency?: string
    sub_total?: string
    shipping_fee?: string
    seller_discount?: string
    platform_discount?: string
    total_amount?: string
  }
  recipient_address?: TikTokAddress
  line_items: TikTokLineItem[]
}

export type TikTokReturn = {
  return_id: string
  order_id: string
  return_type?: string // REFUND | RETURN_AND_REFUND | REPLACEMENT
  return_status?: string
  update_time?: number
  refund_amount?: { currency?: string; refund_total?: string }
  return_line_items?: { order_line_item_id?: string; seller_sku?: string }[]
}

export type TikTokProduct = { id: string; title?: string; status?: string; skus?: { id: string; seller_sku?: string; price?: { sale_price?: string; currency?: string } }[] }

export class TikTokShopClient {
  constructor(private config: TikTokShopConfig, private fetchImpl: Fetch = globalThis.fetch as unknown as Fetch, private now = () => Date.now()) {}

  async call<T = any>(method: "GET" | "POST" | "PUT", area: string, action: string, opts: { query?: Record<string, string>; body?: unknown } = {}): Promise<T> {
    const path = `/${area}/${this.config.apiVersion}/${action}`
    const query: Record<string, string> = {
      ...(opts.query ?? {}),
      app_key: this.config.appKey,
      timestamp: String(Math.floor(this.now() / 1000)),
    }
    if (this.config.shopCipher && area !== "authorization") query.shop_cipher = this.config.shopCipher
    const body = method === "GET" || opts.body === undefined ? "" : JSON.stringify(opts.body)
    query.sign = signRequest(path, query, body, this.config.appSecret)

    const url = `${this.config.apiBase}${path}?${new URLSearchParams(query).toString()}`
    const res = await this.fetchImpl(url, {
      method,
      headers: { "content-type": "application/json", "x-tts-access-token": this.config.accessToken },
      body: body || undefined,
    })
    const json = await res.json()
    if (json?.code !== 0) throw new TikTokShopApiError(json?.code ?? res.status, json?.message ?? "error", path)
    return json.data as T
  }

  /** Orders updated in [from, to) (unix seconds), all pages. */
  async searchOrders(updateTimeGe: number, updateTimeLt: number): Promise<TikTokOrder[]> {
    const out: TikTokOrder[] = []
    let page_token = ""
    do {
      const data = await this.call<{ orders?: TikTokOrder[]; next_page_token?: string }>("POST", "order", "orders/search", {
        query: { page_size: "50", ...(page_token ? { page_token } : {}) },
        body: { update_time_ge: updateTimeGe, update_time_lt: updateTimeLt },
      })
      out.push(...(data.orders ?? []))
      page_token = data.next_page_token ?? ""
    } while (page_token)
    return out
  }

  async getOrders(ids: string[]): Promise<TikTokOrder[]> {
    const data = await this.call<{ orders?: TikTokOrder[] }>("GET", "order", "orders", { query: { ids: ids.join(",") } })
    return data.orders ?? []
  }

  async searchProducts(): Promise<TikTokProduct[]> {
    const out: TikTokProduct[] = []
    let page_token = ""
    do {
      const data = await this.call<{ products?: TikTokProduct[]; next_page_token?: string }>("POST", "product", "products/search", {
        query: { page_size: "100", ...(page_token ? { page_token } : {}) },
        body: {},
      })
      out.push(...(data.products ?? []))
      page_token = data.next_page_token ?? ""
    } while (page_token)
    return out
  }

  updateInventory(productId: string, skus: { id: string; quantity: number }[], warehouseId?: string) {
    return this.call("POST", "product", `products/${productId}/inventory/update`, {
      body: { skus: skus.map((s) => ({ id: s.id, inventory: [{ quantity: s.quantity, ...(warehouseId ? { warehouse_id: warehouseId } : {}) }] })) },
    })
  }

  updatePrices(productId: string, skus: { id: string; amount: string; currency: string }[]) {
    return this.call("POST", "product", `products/${productId}/prices/update`, {
      body: { skus: skus.map((s) => ({ id: s.id, price: { amount: s.amount, currency: s.currency } })) },
    })
  }

  /** Self-shipped order: tell TikTok it left with this tracking number. */
  markShipped(orderId: string, trackingNumber: string, shippingProviderId: string, lineItemIds?: string[]) {
    return this.call("POST", "fulfillment", `orders/${orderId}/packages`, {
      body: { tracking_number: trackingNumber, shipping_provider_id: shippingProviderId, ...(lineItemIds?.length ? { order_line_item_ids: lineItemIds } : {}) },
    })
  }

  async searchReturns(updateTimeGe: number, updateTimeLt: number): Promise<TikTokReturn[]> {
    const out: TikTokReturn[] = []
    let page_token = ""
    do {
      const data = await this.call<{ return_orders?: TikTokReturn[]; next_page_token?: string }>("POST", "return_refund", "returns/search", {
        query: { page_size: "50", ...(page_token ? { page_token } : {}) },
        body: { update_time_ge: updateTimeGe, update_time_lt: updateTimeLt },
      })
      out.push(...(data.return_orders ?? []))
      page_token = data.next_page_token ?? ""
    } while (page_token)
    return out
  }
}
