/**
 * Server-side Purchase events after a real (test-provider) checkout. Fake HTTP; never calls Meta or TikTok.
 */
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedStore, SeedResult } from "../../src/lib/seed-store"
import { planCatalog } from "../../src/lib/catalog"
import { sendPurchaseEvents } from "../../src/modules/channels/lib/conversions/send"
import { metaCapiConfig, tiktokEventsConfig } from "../../src/modules/channels/lib/flags"

jest.setTimeout(240 * 1000)

const address = { first_name: "Test", last_name: "Buyer", address_1: "1 Test Street", city: "London", postal_code: "SW1A 1AA", country_code: "gb", phone: "07700 900123" }
const meta = metaCapiConfig({ META_CAPI_ENABLED: "true", META_PIXEL_ID: "123", META_CAPI_ACCESS_TOKEN: "meta-token" })
const tiktok = tiktokEventsConfig({ TIKTOK_EVENTS_ENABLED: "true", TIKTOK_PIXEL_CODE: "PIXEL", TIKTOK_EVENTS_ACCESS_TOKEN: "tt-token" })

function fakeHttp() {
  const calls: { url: string; headers: Record<string, string>; body: any }[] = []
  const fetch = async (url: string, init?: any) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) })
    return { status: 200, json: async () => (url.includes("graph.facebook.com") ? { events_received: 1 } : { code: 0, message: "OK" }) }
  }
  return { fetch, calls }
}

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let seed: SeedResult
    let headers: { headers: Record<string, string> }
    beforeEach(async () => {
      seed = await seedStore(getContainer())
      headers = { headers: { "x-publishable-api-key": seed.publishableKey } }
    })

    async function placeOrder(metadata: Record<string, unknown>) {
      const sku = planCatalog().find((p) => p.handle === "silk-sleep-set")!.variants[0].sku
      const { data: p } = await api.get(`/store/products?handle=silk-sleep-set&fields=variants.id,variants.sku`, headers)
      const variant_id = p.products[0].variants.find((v: any) => v.sku === sku).id
      const { data } = await api.post(
        "/store/carts",
        { region_id: seed.regionId, email: "buyer@example.com", items: [{ variant_id, quantity: 1 }], shipping_address: address, billing_address: address, metadata },
        headers
      )
      const cartId = data.cart.id
      const { data: so } = await api.get(`/store/shipping-options?cart_id=${cartId}`, headers)
      await api.post(`/store/carts/${cartId}/shipping-methods`, { option_id: so.shipping_options[0].id }, headers)
      const { data: pc } = await api.post("/store/payment-collections", { cart_id: cartId }, headers)
      await api.post(`/store/payment-collections/${pc.payment_collection.id}/payment-sessions`, { provider_id: "pp_system_default" }, headers)
      const { data: done } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
      return done.order.id as string
    }

    describe("Meta CAPI + TikTok Events Purchase", () => {
      it("sends once per platform with the browser's event_id when the shopper consented", async () => {
        const orderId = await placeOrder({ ad_consent: true, event_id: "evt-abc", ad_context: { fbp: "fb.1.2.3", client_user_agent: "UA" } })
        const { fetch, calls } = fakeHttp()
        expect(await sendPurchaseEvents(getContainer(), orderId, { meta, tiktok, fetch })).toEqual({ meta: "sent", tiktok: "sent" })

        const m = calls.find((c) => c.url === "https://graph.facebook.com/v24.0/123/events")!
        expect(m.body.access_token).toBe("meta-token")
        expect(m.body.data[0]).toMatchObject({ event_name: "Purchase", event_id: "evt-abc", custom_data: { currency: "GBP", value: 59, order_id: orderId } })
        expect(m.body.data[0].user_data.fbp).toBe("fb.1.2.3")
        expect(JSON.stringify(m.body)).not.toContain("buyer@example.com")

        const t = calls.find((c) => c.url.startsWith("https://business-api.tiktok.com/open_api/v1.3/event/track"))!
        expect(t.headers["Access-Token"]).toBe("tt-token")
        expect(t.body).toMatchObject({ event_source: "web", event_source_id: "PIXEL", data: [{ event: "Purchase", event_id: "evt-abc" }] })

        calls.length = 0
        expect(await sendPurchaseEvents(getContainer(), orderId, { meta, tiktok, fetch })).toEqual({ meta: "already sent", tiktok: "already sent" })
        expect(calls).toHaveLength(0)
      })

      it("sends nothing without consent, without an event_id, or while switched off", async () => {
        const { fetch, calls } = fakeHttp()
        const noConsent = await placeOrder({ event_id: "evt-1" })
        expect(await sendPurchaseEvents(getContainer(), noConsent, { meta, tiktok, fetch })).toEqual({ skipped: "no ad consent" })
        const noId = await placeOrder({ ad_consent: true })
        expect(await sendPurchaseEvents(getContainer(), noId, { meta, tiktok, fetch })).toEqual({ skipped: "no event_id from the storefront" })
        const consented = await placeOrder({ ad_consent: true, event_id: "evt-2" })
        expect(await sendPurchaseEvents(getContainer(), consented, { meta: metaCapiConfig({}), tiktok: tiktokEventsConfig({}), fetch })).toEqual({ skipped: "ad events are off" })
        expect(calls).toHaveLength(0)
      })

      it("retries a platform that failed, without re-sending the one that worked", async () => {
        const orderId = await placeOrder({ ad_consent: true, event_id: "evt-3" })
        const calls: string[] = []
        let tiktokUp = false
        const fetch = async (url: string) => {
          calls.push(url)
          if (url.includes("tiktok") && !tiktokUp) return { status: 500, json: async () => ({ code: 50000, message: "down" }) }
          return { status: 200, json: async () => (url.includes("facebook") ? { events_received: 1 } : { code: 0 }) }
        }
        expect(await sendPurchaseEvents(getContainer(), orderId, { meta, tiktok, fetch })).toEqual({ meta: "sent", tiktok: "failed" })
        tiktokUp = true
        expect(await sendPurchaseEvents(getContainer(), orderId, { meta, tiktok, fetch })).toEqual({ meta: "already sent", tiktok: "sent" })
        expect(calls.filter((u) => u.includes("facebook"))).toHaveLength(1)
      })
    })
  },
})
