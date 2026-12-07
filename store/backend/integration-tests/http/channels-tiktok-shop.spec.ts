/**
 * TikTok Shop connector against recorded fixtures and a fake API. Never calls TikTok.
 */
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createHmac } from "crypto"
import { createOrderFulfillmentWorkflow, createOrderShipmentWorkflow } from "@medusajs/medusa/core-flows"
import { seedStore } from "../../src/lib/seed-store"
import { CHANNELS_MODULE } from "../../src/modules/channels"
import { tiktokShopConfig } from "../../src/modules/channels/lib/flags"
import { connector } from "../../src/modules/channels/lib/tiktok/sync"
import { exchangeAuthCode, refreshIfDue } from "../../src/modules/channels/lib/tiktok/auth"
import order from "../../src/modules/channels/__tests__/fixtures/tiktok-order-awaiting-shipment.json"
import unknownSku from "../../src/modules/channels/__tests__/fixtures/tiktok-order-unknown-sku.json"
import webhook from "../../src/modules/channels/__tests__/fixtures/tiktok-webhook-order-status.json"

jest.setTimeout(240 * 1000)

const ENV = {
  TIKTOK_SHOP_ENABLED: "true",
  TIKTOK_SHOP_PUSH_STOCK: "true",
  TIKTOK_SHOP_PUSH_LISTINGS: "true",
  TIKTOK_SHOP_APP_KEY: "test-app-key",
  TIKTOK_SHOP_APP_SECRET: "test-app-secret",
  TIKTOK_SHOP_ACCESS_TOKEN: "test-token",
  TIKTOK_SHOP_SHOP_CIPHER: "test-cipher",
  TIKTOK_SHOP_SHIPPING_PROVIDER_ID: "royal-mail",
}

/** Fake TikTok API: answers from fixtures and records every call. */
function fakeApi(orders: Record<string, any>, products: any[] = [], returns: any[] = []) {
  const calls: { path: string; body: any }[] = []
  const fetch = async (url: string, init?: any) => {
    const path = new URL(url).pathname
    const body = init?.body ? JSON.parse(init.body) : undefined
    calls.push({ path, body })
    let data: any = {}
    if (path.endsWith("/orders/search")) data = { orders: Object.values(orders) }
    else if (path.endsWith("/order/202309/orders")) data = { orders: new URL(url).searchParams.get("ids")!.split(",").map((id) => orders[id]).filter(Boolean) }
    else if (path.endsWith("/products/search")) data = { products }
    else if (path.endsWith("/returns/search")) data = { return_orders: returns }
    return { status: 200, json: async () => ({ code: 0, message: "Success", data }) }
  }
  return { fetch, calls }
}

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    const saved = { ...process.env }
    // The seed leaves sleep-tiktok-shop off; the owner switches it on when connecting (checklist step 5).
    async function enableChannel(on = true) {
      const channels = getContainer().resolve(Modules.SALES_CHANNEL)
      const [c] = await channels.listSalesChannels({ name: "sleep-tiktok-shop" })
      await channels.updateSalesChannels(c.id, { is_disabled: !on })
    }
    beforeEach(async () => {
      await seedStore(getContainer())
      await enableChannel()
    })
    afterEach(() => {
      process.env = { ...saved }
      jest.restoreAllMocks()
    })

    const config = () => tiktokShopConfig({ ...process.env, ...ENV })
    const query = () => getContainer().resolve(ContainerRegistrationKeys.QUERY)
    const tiktokOrders = async () =>
      (
        await query().graph({
          entity: "order",
          fields: ["id", "status", "total", "metadata", "sales_channel.name", "items.quantity", "items.unit_price", "items.variant_sku"],
        })
      ).data.filter((o: any) => o.metadata?.source === "tiktok_shop") as any[]

    describe("TikTok Shop connector (handover/notes/backend.md §3b)", () => {
      it("does nothing while off", async () => {
        const { fetch, calls } = fakeApi({ [order.id]: order })
        const sync = connector(getContainer(), { config: tiktokShopConfig({}), fetch })
        expect(await sync.importOrders()).toEqual({ skipped: "TikTok Shop is off" })
        expect(await sync.pushStock()).toEqual({ skipped: "Stock push is off" })
        expect(calls).toHaveLength(0)
      })

      it("imports a paid order once into sleep-tiktok-shop at TikTok's prices, reserves stock, and pushes the new stock level", async () => {
        const { fetch, calls } = fakeApi({ [order.id]: order }, [
          { id: "1729", skus: [{ id: "1729-1", seller_sku: "SLP-CASE-MIST-STAN", price: { sale_price: "39.00", currency: "GBP" } }] },
        ])
        const sync = connector(getContainer(), { config: config(), fetch })

        const first = await sync.importOrders()
        expect((first as any).results[0]).toMatchObject({ result: "import" })
        await sync.importOrders() // catch-up run sees the same order again
        await sync.processOrderIds([order.id]) // and the webhook fires too

        const imported = await tiktokOrders()
        expect(imported).toHaveLength(1)
        const o = imported[0]
        expect(o.sales_channel.name).toBe("sleep-tiktok-shop")
        expect(o.metadata).toMatchObject({ external_order_id: order.id, paid_externally: true })
        expect(o.metadata.dice_roll).toBeUndefined()
        expect(Number(o.total)).toBe(108) // 2 × £39 + 1 × £30 as sold on TikTok, free delivery
        expect(o.items.map((i: any) => [i.variant_sku, Number(i.quantity), Number(i.unit_price)]).sort()).toEqual([
          ["SLP-CASE-MIST-STAN", 2, 39],
          ["SLP-MASK-MIDN", 1, 30],
        ])

        const { data: reservations } = await query().graph({ entity: "reservation", fields: ["quantity", "line_item_id"] })
        expect(reservations.reduce((n: number, r: any) => n + Number(r.quantity), 0)).toBe(3)

        await sync.pushStock()
        const push = calls.find((c) => c.path === "/product/202309/products/1729/inventory/update")!
        expect(push.body.skus).toEqual([{ id: "1729-1", inventory: [{ quantity: 4 }] }]) // 6 opening − 2 reserved
        calls.length = 0
        await sync.pushStock()
        expect(calls.some((c) => c.path.endsWith("/inventory/update"))).toBe(false) // unchanged → not re-sent
      })

      it("holds an order with an unknown SKU and alerts the owner, then cancels an imported order cancelled on TikTok", async () => {
        const orders: Record<string, any> = { [unknownSku.id]: unknownSku, [order.id]: order }
        const { fetch } = fakeApi(orders)
        const sync = connector(getContainer(), { config: config(), fetch })
        await sync.importOrders()

        const service: any = getContainer().resolve(CHANNELS_MODULE)
        const [held] = await service.listTikTokShopOrders({ tiktok_order_id: unknownSku.id })
        expect(held).toMatchObject({ state: "held", medusa_order_id: null })
        const alerts = await service.listChannelAlerts({ kind: "unknown_sku" })
        expect(alerts.map((a: any) => a.ref)).toEqual([unknownSku.id])
        expect((await tiktokOrders()).map((o) => o.metadata.external_order_id)).toEqual([order.id])

        orders[order.id] = { ...order, status: "CANCELLED" }
        await sync.processOrderIds([order.id])
        expect((await tiktokOrders())[0].status).toBe("canceled")
        const { data: reservations } = await query().graph({ entity: "reservation", fields: ["id"] })
        expect(reservations).toHaveLength(0)
      })

      it("waits with an alert while the sleep-tiktok-shop channel is still disabled", async () => {
        await enableChannel(false)
        const { fetch } = fakeApi({ [order.id]: order })
        const sync = connector(getContainer(), { config: config(), fetch })
        await sync.importOrders()
        expect(await tiktokOrders()).toHaveLength(0)
        const service: any = getContainer().resolve(CHANNELS_MODULE)
        expect((await service.listChannelAlerts({ kind: "channel_disabled" })).length).toBe(1)
        await enableChannel()
        await sync.importOrders() // failed orders are retried on the next run
        expect(await tiktokOrders()).toHaveLength(1)
      })

      it("ships in Medusa like any order and sends the tracking number to TikTok once", async () => {
        const { fetch, calls } = fakeApi({ [order.id]: order })
        const sync = connector(getContainer(), { config: config(), fetch })
        await sync.importOrders()
        const [o] = await tiktokOrders()
        const { data } = await query().graph({ entity: "order", fields: ["items.id", "items.quantity"], filters: { id: o.id } })
        const items = (data[0] as any).items.map((i: any) => ({ id: i.id, quantity: Number(i.quantity) }))
        const { result: f } = await createOrderFulfillmentWorkflow(getContainer()).run({ input: { order_id: o.id, items } })
        await createOrderShipmentWorkflow(getContainer()).run({
          input: { order_id: o.id, fulfillment_id: f.id, items, labels: [{ tracking_number: "RM123456789GB", tracking_url: "", label_url: "" }] },
        })
        expect(await sync.pushTracking(f.id)).toEqual({ sent: "RM123456789GB" })
        expect(calls.find((c) => c.path === `/fulfillment/202309/orders/${order.id}/packages`)!.body).toEqual({ tracking_number: "RM123456789GB", shipping_provider_id: "royal-mail" })
        expect(await sync.pushTracking(f.id)).toEqual({ skipped: "Tracking already sent" })
      })

      it("mirrors a TikTok return onto the Medusa order and alerts the owner to receive it", async () => {
        const ret = { return_id: "ret-1", order_id: order.id, return_type: "RETURN_AND_REFUND", return_status: "AWAITING_BUYER_SHIP", update_time: 1765070000, refund_amount: { currency: "GBP", refund_total: "39.00" }, return_line_items: [{ order_line_item_id: "li-1", seller_sku: "SLP-CASE-MIST-STAN" }] }
        const { fetch } = fakeApi({ [order.id]: order }, [], [ret])
        const sync = connector(getContainer(), { config: config(), fetch })
        await sync.importOrders()
        expect(await sync.mirrorReturns()).toEqual({ mirrored: 1 })
        await sync.mirrorReturns() // same return again: still one entry
        const [o] = await tiktokOrders()
        expect(o.metadata.tiktok_returns).toEqual([expect.objectContaining({ return_id: "ret-1", refund: "39.00", skus: ["SLP-CASE-MIST-STAN"] })])
        const service: any = getContainer().resolve(CHANNELS_MODULE)
        expect((await service.listChannelAlerts({ kind: "return_incoming" })).map((a: any) => a.ref)).toEqual(["ret-1"])
      })

      it("connects through the authorisation callback flow, stores the token + cipher, and refreshes before expiry", async () => {
        const { TIKTOK_SHOP_ACCESS_TOKEN, TIKTOK_SHOP_SHOP_CIPHER, ...withoutTokens } = ENV
        const cfg = tiktokShopConfig(withoutTokens)
        const service: any = getContainer().resolve(CHANNELS_MODULE)
        const api = fakeApi({ [order.id]: order })

        expect(await connector(getContainer(), { config: cfg, fetch: api.fetch }).importOrders()).toEqual({ skipped: "TikTok Shop not authorised" })
        expect((await service.listChannelAlerts({ kind: "not_authorised" })).length).toBe(1)

        const nowS = 1765065600
        const authFetch = async (url: string, init?: any) => {
          if (url.includes("/api/v2/token/get")) return { status: 200, json: async () => ({ code: 0, data: { access_token: "stored-token", access_token_expire_in: nowS + 7 * 86400, refresh_token: "r1", refresh_token_expire_in: nowS + 60 * 86400 } }) }
          if (url.includes("/api/v2/token/refresh")) return { status: 200, json: async () => ({ code: 0, data: { access_token: "fresh-token", access_token_expire_in: nowS + 14 * 86400, refresh_token: "r2", refresh_token_expire_in: nowS + 60 * 86400 } }) }
          if (url.includes("/authorization/202309/shops")) {
            expect(init.headers["x-tts-access-token"]).toBe("stored-token")
            expect(new URL(url).searchParams.get("shop_cipher")).toBeNull()
            return { status: 200, json: async () => ({ code: 0, data: { shops: [{ id: "shop1", name: "Evenfall UK", region: "GB", cipher: "stored-cipher" }] } }) }
          }
          return api.fetch(url, init)
        }
        expect(await exchangeAuthCode(service, cfg, "auth-code", authFetch as any)).toMatchObject({ shop_cipher: "stored-cipher", shop_name: "Evenfall UK" })

        const calls: any[] = []
        const recording = async (url: string, init?: any) => (calls.push({ url, init }), authFetch(url, init))
        await connector(getContainer(), { config: cfg, fetch: recording as any }).importOrders()
        expect(await tiktokOrders()).toHaveLength(1)
        expect(calls[0].init.headers["x-tts-access-token"]).toBe("stored-token")
        expect(new URL(calls[0].url).searchParams.get("shop_cipher")).toBe("stored-cipher")

        expect(await refreshIfDue(service, cfg, authFetch as any, (nowS + 1 * 86400) * 1000)).toBe(false) // 6 days left
        expect(await refreshIfDue(service, cfg, authFetch as any, (nowS + 6 * 86400) * 1000)).toBe(true) // 1 day left
        expect(await service.getState("tiktok_shop.auth")).toMatchObject({ access_token: "fresh-token", refresh_token: "r2", shop_cipher: "stored-cipher" })
      })

      it("listing sync pushes the store price to a TikTok SKU that differs and flags unlisted products", async () => {
        const { fetch, calls } = fakeApi({}, [
          { id: "1729", skus: [{ id: "1729-1", seller_sku: "SLP-CASE-MIST-STAN", price: { sale_price: "35.00", currency: "GBP" } }] },
        ])
        const result: any = await connector(getContainer(), { config: config(), fetch }).syncListings()
        expect(result.priceUpdates).toBe(1)
        expect(calls.find((c) => c.path.endsWith("/prices/update"))!.body).toEqual({ skus: [{ id: "1729-1", price: { amount: "39.00", currency: "GBP" } }] })
        expect(result.unlisted).toContain("SLP-SET-MIST-KING")
      })

      it("webhook: 404 while off, 401 on a bad signature, imports on a good one", async () => {
        const raw = JSON.stringify(webhook)
        const off = await api.post("/hooks/tiktok-shop", webhook).catch((e: any) => e.response)
        expect(off.status).toBe(404)

        Object.assign(process.env, ENV)
        const bad = await api.post("/hooks/tiktok-shop", raw, { headers: { "content-type": "application/json", authorization: "nope" } }).catch((e: any) => e.response)
        expect(bad.status).toBe(401)

        const { fetch } = fakeApi({ [order.id]: order })
        jest.spyOn(globalThis, "fetch").mockImplementation(fetch as any)
        const sig = createHmac("sha256", ENV.TIKTOK_SHOP_APP_SECRET).update(ENV.TIKTOK_SHOP_APP_KEY + raw).digest("hex")
        const ok = await api.post("/hooks/tiktok-shop", raw, { headers: { "content-type": "application/json", authorization: sig } })
        expect(ok.status).toBe(200)
        expect(ok.data.results[0]).toMatchObject({ result: "import" })
        expect(await tiktokOrders()).toHaveLength(1)
      })
    })
  },
})
