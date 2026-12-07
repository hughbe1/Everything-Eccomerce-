import { createHmac } from "crypto"
import { signRequest, TikTokShopClient, verifyWebhook } from "../lib/tiktok/client"
import { mapAddress, planOrder } from "../lib/tiktok/mapping"
import { tiktokShopConfig } from "../lib/flags"
import order from "./fixtures/tiktok-order-awaiting-shipment.json"
import unknownSku from "./fixtures/tiktok-order-unknown-sku.json"
import webhook from "./fixtures/tiktok-webhook-order-status.json"

const skus = new Map([
  ["SLP-CASE-MIST-STAN", { id: "variant_case", title: "Silk Pillowcase (Mist / Standard)" }],
  ["SLP-MASK-MIDN", { id: "variant_mask", title: "Contoured Eye Mask (Midnight)" }],
])

describe("TikTok Shop signing", () => {
  it("signs path + sorted params (minus sign/access_token) + body, wrapped in the secret", () => {
    const query = { timestamp: "1765065600", app_key: "appkey", shop_cipher: "cipher", access_token: "x", sign: "old" }
    const body = '{"update_time_ge":1}'
    const expected = createHmac("sha256", "secret")
      .update("secret/order/202309/orders/searchapp_keyappkeyshop_ciphercipher" + "timestamp1765065600" + body + "secret")
      .digest("hex")
    expect(signRequest("/order/202309/orders/search", query, body, "secret")).toBe(expected)
  })

  it("sends the token in x-tts-access-token and the signature in the query", async () => {
    const calls: { url: string; init: any }[] = []
    const fetch = async (url: string, init: any) => {
      calls.push({ url, init })
      return { status: 200, json: async () => ({ code: 0, data: { orders: [order], next_page_token: "" } }) }
    }
    const config = tiktokShopConfig({ TIKTOK_SHOP_ENABLED: "true", TIKTOK_SHOP_APP_KEY: "k", TIKTOK_SHOP_APP_SECRET: "s", TIKTOK_SHOP_ACCESS_TOKEN: "tok", TIKTOK_SHOP_SHOP_CIPHER: "c" })
    const client = new TikTokShopClient(config, fetch as any, () => 1765065600000)
    const orders = await client.searchOrders(1, 2)
    expect(orders).toHaveLength(1)
    const url = new URL(calls[0].url)
    expect(url.origin + url.pathname).toBe("https://open-api.tiktokglobalshop.com/order/202309/orders/search")
    expect(url.searchParams.get("app_key")).toBe("k")
    expect(url.searchParams.get("shop_cipher")).toBe("c")
    expect(url.searchParams.get("access_token")).toBeNull()
    const { sign, ...rest } = Object.fromEntries(url.searchParams)
    expect(sign).toBe(signRequest(url.pathname, rest, calls[0].init.body, "s"))
    expect(calls[0].init.headers["x-tts-access-token"]).toBe("tok")
  })

  it("throws on a non-zero API code", async () => {
    const fetch = async () => ({ status: 200, json: async () => ({ code: 105002, message: "Expired credentials" }) })
    const config = tiktokShopConfig({ TIKTOK_SHOP_APP_KEY: "k", TIKTOK_SHOP_APP_SECRET: "s" })
    await expect(new TikTokShopClient(config, fetch as any).getOrders(["1"])).rejects.toThrow("105002 Expired credentials")
  })
})

describe("TikTok Shop webhook check", () => {
  const raw = JSON.stringify(webhook)
  const good = createHmac("sha256", "secret").update("appkey" + raw).digest("hex")
  it("accepts HMAC(app_key + raw body)", () => expect(verifyWebhook("appkey", "secret", raw, good)).toBe(true))
  it("rejects a changed body, a wrong signature or no secret", () => {
    expect(verifyWebhook("appkey", "secret", raw.replace("AWAITING", "CANCELLED"), good)).toBe(false)
    expect(verifyWebhook("appkey", "secret", raw, "deadbeef")).toBe(false)
    expect(verifyWebhook("appkey", "", raw, good)).toBe(false)
    expect(verifyWebhook("appkey", "secret", raw, undefined)).toBe(false)
  })
})

describe("TikTok Shop order plan (recorded fixtures)", () => {
  it("imports a paid order: units grouped by SKU and price, TikTok's prices as paid, no email to buyer", () => {
    const plan = planOrder(order as any, skus, false)
    if (plan.action !== "import") throw new Error(plan.action)
    expect(plan.items).toEqual([
      { variant_id: "variant_case", seller_sku: "SLP-CASE-MIST-STAN", title: "Evenfall 22 Momme Mulberry Silk Pillowcase, Zip", quantity: 2, unit_price: 39, tiktok_line_item_ids: ["li-1", "li-2"] },
      { variant_id: "variant_mask", seller_sku: "SLP-MASK-MIDN", title: "Evenfall Contoured Mulberry Silk Eye Mask", quantity: 1, unit_price: 30, tiktok_line_item_ids: ["li-3"] },
    ])
    expect(plan.total).toBe(108)
    expect(plan.shipping_amount).toBe(0)
    expect(plan.currency_code).toBe("gbp")
    expect(plan.metadata).toMatchObject({ source: "tiktok_shop", external_order_id: "576461413038785752", paid_externally: true })
    expect(plan.address).toMatchObject({ first_name: "Test", last_name: "Buyer", city: "London", province: "Greater London", postal_code: "SW1A 1AA", country_code: "gb" })
  })

  it("holds an order with an unknown SKU instead of guessing", () => {
    const plan = planOrder(unknownSku as any, skus, false)
    expect(plan).toMatchObject({ action: "hold", unknown_skus: ["SLP-CASE-TEAL-STAN"] })
  })

  it("waits for unpaid orders, never re-imports, and cancels imported orders cancelled on TikTok", () => {
    expect(planOrder({ ...order, status: "UNPAID" } as any, skus, false).action).toBe("wait")
    expect(planOrder(order as any, skus, true).action).toBe("wait")
    expect(planOrder({ ...order, status: "CANCELLED" } as any, skus, true).action).toBe("cancel")
    expect(planOrder({ ...order, status: "CANCELLED" } as any, skus, false).action).toBe("wait")
  })

  it("uses a non-routable email when TikTok withholds the buyer's", () => {
    const plan = planOrder({ ...order, buyer_email: "" } as any, skus, false)
    expect(plan.action === "import" && plan.email).toBe("tiktok-576461413038785752@marketplace.invalid")
  })

  it("maps a name-only address", () => {
    expect(mapAddress({ name: "Ada", address_line1: "1 Road", address_line2: "Leeds", postal_code: "LS1 1AA" })).toMatchObject({ first_name: "Ada", last_name: "", city: "Leeds", country_code: "gb" })
  })

  it("is off unless the flag and all credentials are set", () => {
    expect(tiktokShopConfig({}).enabled).toBe(false)
    expect(tiktokShopConfig({ TIKTOK_SHOP_ENABLED: "true", TIKTOK_SHOP_APP_KEY: "k" })).toMatchObject({ enabled: false, missing: ["TIKTOK_SHOP_APP_SECRET"] })
    expect(tiktokShopConfig({ TIKTOK_SHOP_ENABLED: "true", TIKTOK_SHOP_APP_KEY: "k", TIKTOK_SHOP_APP_SECRET: "s" }).enabled).toBe(true)
  })
})
