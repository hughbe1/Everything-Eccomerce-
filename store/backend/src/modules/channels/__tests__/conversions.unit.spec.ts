import { eligibility, metaPurchase, phoneDigits, sha256, tiktokPurchase } from "../lib/conversions/events"
import { metaCapiConfig, tiktokEventsConfig } from "../lib/flags"

const order = {
  id: "order_1",
  email: " Buyer@Example.com ",
  customer_id: "cus_1",
  currency_code: "gbp",
  total: 88,
  created_at: "2026-12-07T10:00:00Z",
  metadata: { ad_consent: true, event_id: "evt-123", ad_context: { fbp: "fb.1.1.1", ttclid: "tt-1", client_ip_address: "203.0.113.9", client_user_agent: "UA", event_source_url: "https://shop.example/checkout" } },
  sales_channel: { name: "sleep" },
  shipping_address: { first_name: "Ada", last_name: "Lovelace", phone: "07700 900123", city: "St Albans", postal_code: "AL1 1AA", country_code: "gb" },
  items: [
    { variant_sku: "SLP-SET-MIST-KING", title: "Silk Sleep Set", quantity: 1, unit_price: 59 },
    { variant_sku: "SLP-CASE-MIST-KING", title: "Silk Pillowcase", quantity: 1, unit_price: 29 },
  ],
}

describe("ad purchase events", () => {
  it("send only with consent, an event_id, and on the own store", () => {
    expect(eligibility(order, "sleep")).toMatchObject({ send: true, eventId: "evt-123" })
    expect(eligibility({ ...order, metadata: { ...order.metadata, ad_consent: false } }, "sleep")).toEqual({ send: false, reason: "no ad consent" })
    expect(eligibility({ ...order, metadata: { ...order.metadata, ad_consent: "true" } }, "sleep")).toEqual({ send: false, reason: "no ad consent" })
    expect(eligibility({ ...order, metadata: { ad_consent: true } }, "sleep")).toEqual({ send: false, reason: "no event_id from the storefront" })
    expect(eligibility({ ...order, sales_channel: { name: "sleep-tiktok-shop" } }, "sleep").send).toBe(false)
    expect(eligibility({ ...order, metadata: null }, "sleep").send).toBe(false)
  })

  it("normalises UK phones", () => {
    expect(phoneDigits("07700 900123")).toBe("447700900123")
    expect(phoneDigits("+44 7700 900123")).toBe("447700900123")
    expect(phoneDigits("0044 7700 900123")).toBe("447700900123")
    expect(phoneDigits("")).toBe("")
  })

  it("builds a Meta Purchase with hashed user data and the browser's event_id", () => {
    const body = metaPurchase(order, "evt-123", order.metadata.ad_context)
    const e = body.data[0]
    expect(e).toMatchObject({ event_name: "Purchase", event_id: "evt-123", action_source: "website", event_time: Date.parse("2026-12-07T10:00:00Z") / 1000, event_source_url: "https://shop.example/checkout" })
    expect(e.user_data).toMatchObject({
      em: [sha256("buyer@example.com")],
      ph: [sha256("447700900123")],
      fn: [sha256("ada")],
      ct: [sha256("stalbans")],
      zp: [sha256("al11aa")],
      country: [sha256("gb")],
      external_id: [sha256("cus_1")],
      fbp: "fb.1.1.1",
      client_ip_address: "203.0.113.9",
    })
    expect(JSON.stringify(e.user_data)).not.toContain("buyer@example.com")
    expect(e.custom_data).toEqual({
      currency: "GBP",
      value: 88,
      order_id: "order_1",
      content_type: "product",
      content_ids: ["SLP-SET-MIST-KING", "SLP-CASE-MIST-KING"],
      contents: [
        { id: "SLP-SET-MIST-KING", quantity: 1, item_price: 59 },
        { id: "SLP-CASE-MIST-KING", quantity: 1, item_price: 29 },
      ],
      num_items: 2,
    })
    expect(body).not.toHaveProperty("test_event_code")
    expect(metaPurchase(order, "evt-123", {}, { testEventCode: "TEST1" })).toHaveProperty("test_event_code", "TEST1")
  })

  it("builds a TikTok event with the same event_id and an E.164 hashed phone", () => {
    const body = tiktokPurchase(order, "evt-123", order.metadata.ad_context, { pixelCode: "PIXEL", eventName: "Purchase" })
    expect(body).toMatchObject({ event_source: "web", event_source_id: "PIXEL" })
    const e = body.data[0]
    expect(e).toMatchObject({ event: "Purchase", event_id: "evt-123", page: { url: "https://shop.example/checkout" } })
    expect(e.user).toEqual({
      email: sha256("buyer@example.com"),
      phone: sha256("+447700900123"),
      external_id: sha256("cus_1"),
      ttclid: "tt-1",
      ip: "203.0.113.9",
      user_agent: "UA",
    })
    expect(e.properties).toMatchObject({ currency: "GBP", value: 88, order_id: "order_1" })
  })

  it("are off by default and need credentials", () => {
    expect(metaCapiConfig({}).enabled).toBe(false)
    expect(metaCapiConfig({ META_CAPI_ENABLED: "true" }).enabled).toBe(false)
    expect(metaCapiConfig({ META_CAPI_ENABLED: "true", META_PIXEL_ID: "1", META_CAPI_ACCESS_TOKEN: "t" }).enabled).toBe(true)
    expect(tiktokEventsConfig({ TIKTOK_EVENTS_ENABLED: "true", TIKTOK_PIXEL_CODE: "P" }).enabled).toBe(false)
  })
})
