import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { capturePaymentWorkflow, updateSalesChannelsWorkflow } from "@medusajs/medusa/core-flows"
import { seedStore, SeedResult } from "../../src/lib/seed-store"
import { planCatalog } from "../../src/lib/catalog"
import { findRoll, refundWin, rollForOrder } from "../../src/modules/dice-roll/lib/dice"

jest.setTimeout(240 * 1000)

const EMAIL = "buyer@example.com"
const uk = {
  first_name: "Test",
  last_name: "Buyer",
  address_1: "1 Test Street",
  city: "London",
  postal_code: "SW1A 1AA",
  country_code: "gb",
}
const jersey = { ...uk, city: "St Helier", postal_code: "JE2 3AB", country_code: "je" }

const ENV_KEYS = ["DICE_PROMO_ENABLED", "DICE_PROMO_START", "DICE_PROMO_END", "DICE_FORCE_ROLL", "NODE_ENV"]
const savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]))
function restoreEnv() {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k]
    else process.env[k] = savedEnv[k]
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let seed: SeedResult
    let headers: { headers: Record<string, string> }

    beforeEach(async () => {
      restoreEnv()
      process.env.DICE_PROMO_ENABLED = "true"
      seed = await seedStore(getContainer())
      headers = { headers: { "x-publishable-api-key": seed.publishableKey } }
    })
    afterAll(restoreEnv)

    async function variantId(handle: string, options: Record<string, string>) {
      const planned = planCatalog()
        .find((p) => p.handle === handle)!
        .variants.find((v) => Object.entries(options).every(([k, val]) => v.options[k] === val))!
      const { data } = await api.get(`/store/products?handle=${handle}&fields=variants.id,variants.sku`, headers)
      return data.products[0].variants.find((v: any) => v.sku === planned.sku).id as string
    }

    /** Places an order (manual test payment provider) and, unless told not to, captures the payment. */
    async function placeOrder(opts: { to?: typeof uk; capture?: boolean } = {}) {
      const mask = await variantId("contoured-eye-mask", { Colour: "Champagne" })
      const to = opts.to ?? uk
      const { data: c } = await api.post(
        "/store/carts",
        { region_id: seed.regionId, email: EMAIL, items: [{ variant_id: mask, quantity: 1 }], shipping_address: to, billing_address: to },
        headers
      )
      const cartId = c.cart.id
      const { data: so } = await api.get(`/store/shipping-options?cart_id=${cartId}`, headers)
      await api.post(`/store/carts/${cartId}/shipping-methods`, { option_id: so.shipping_options[0].id }, headers)
      const { data: pc } = await api.post("/store/payment-collections", { cart_id: cartId }, headers)
      await api.post(
        `/store/payment-collections/${pc.payment_collection.id}/payment-sessions`,
        { provider_id: "pp_system_default" },
        headers
      )
      const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
      expect(data.type).toBe("order")
      const order = data.order
      if (opts.capture !== false) {
        const payments = await paymentsOf(order.id)
        await capturePaymentWorkflow(getContainer()).run({ input: { payment_id: payments[0].id } })
      }
      return order as { id: string; total: number; item_total: number; shipping_total: number }
    }

    async function paymentsOf(orderId: string) {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "order",
        fields: ["payment_collections.payments.id", "payment_collections.payments.refunds.*"],
        filters: { id: orderId },
      })
      return (data[0] as any).payment_collections.flatMap((pc: any) => pc.payments)
    }

    async function refundedTotal(orderId: string) {
      const payments = await paymentsOf(orderId)
      const refunds = payments.flatMap((p: any) => p.refunds ?? [])
      return { count: refunds.length, amount: refunds.reduce((s: number, r: any) => s + Number(r.amount), 0) }
    }

    async function setChannelDice(dice: Record<string, unknown> | "") {
      const container = getContainer()
      const [channel] = await container.resolve(Modules.SALES_CHANNEL).listSalesChannels({ name: "sleep" })
      await updateSalesChannelsWorkflow(container).run({
        input: { selector: { id: channel.id }, update: { metadata: { ...(channel.metadata ?? {}), dice_roll: dice } } },
      })
    }

    /** Lets the in-process subscribers (order.placed, payment.captured, dice_roll.won) finish. */
    async function settle(orderId: string) {
      for (let i = 0; i < 40; i++) {
        const r = await findRoll(getContainer(), orderId)
        if (!r || r.status !== "refund_pending") break
        await wait(250)
      }
      await wait(500)
    }

    it("a 6 refunds the item total, never the delivery charge, exactly once", async () => {
      process.env.DICE_FORCE_ROLL = "6"
      const order = await placeOrder()
      expect(order.shipping_total).toBe(3.95)
      expect(order.item_total).toBe(24)

      const outcome = await rollForOrder(getContainer(), order.id)
      expect(outcome.rolled).toBe(true)
      await settle(order.id)

      // The subscriber, a direct call and two concurrent retries all try to refund.
      await Promise.all([refundWin(getContainer(), order.id), refundWin(getContainer(), order.id)])
      await refundWin(getContainer(), order.id)

      const roll = (await findRoll(getContainer(), order.id))!
      expect(roll).toMatchObject({ roll: 6, won: true, status: "refunded", forced: true })
      expect(Number(roll.refund_amount)).toBe(24)
      expect(roll.refund_id).toBeTruthy()
      expect(await refundedTotal(order.id)).toEqual({ count: 1, amount: 24 })
    })

    it("no double rolls: many callers at once store exactly one roll", async () => {
      process.env.DICE_FORCE_ROLL = "3"
      const order = await placeOrder()
      const outcomes = await Promise.all(Array.from({ length: 6 }, () => rollForOrder(getContainer(), order.id)))
      const ids = new Set(outcomes.map((o) => (o.rolled ? o.record.id : null)))
      expect(ids.size).toBe(1)
      const rows = await (getContainer().resolve("diceRoll") as any).listDiceRolls({ order_id: order.id })
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({ roll: 3, won: false, status: "no_win", refund_amount: null })

      // A later roll attempt (e.g. a different forced value) never changes it.
      process.env.DICE_FORCE_ROLL = "6"
      const again = await rollForOrder(getContainer(), order.id)
      expect(again.rolled && again.record.roll).toBe(3)
      await settle(order.id)
      expect((await refundedTotal(order.id)).count).toBe(0)
    })

    it("the payment.captured subscriber rolls a paid order on its own", async () => {
      process.env.DICE_FORCE_ROLL = "2"
      const order = await placeOrder()
      let roll: Awaited<ReturnType<typeof findRoll>> = null
      for (let i = 0; i < 40 && !roll; i++) {
        roll = await findRoll(getContainer(), order.id)
        if (!roll) await wait(250)
      }
      expect(roll).toMatchObject({ roll: 2, won: false })
    })

    it("flag off = no roll", async () => {
      delete process.env.DICE_PROMO_ENABLED
      const order = await placeOrder()
      expect(await rollForOrder(getContainer(), order.id)).toEqual({ rolled: false, reason: "promo_disabled" })
      expect(await findRoll(getContainer(), order.id)).toBeNull()
    })

    it("channel switched off or without dice settings = no roll; outside the dates = no roll", async () => {
      await setChannelDice({ enabled: false, starts_at: null, ends_at: null })
      const a = await placeOrder()
      expect(await rollForOrder(getContainer(), a.id)).toEqual({ rolled: false, reason: "channel_off" })

      await setChannelDice("") // removes the key, like a marketplace channel (D-031)
      const b = await placeOrder()
      expect(await rollForOrder(getContainer(), b.id)).toEqual({ rolled: false, reason: "channel_off" })

      await setChannelDice({ enabled: true, starts_at: "2099-01-01", ends_at: null })
      const c = await placeOrder()
      expect(await rollForOrder(getContainer(), c.id)).toEqual({ rolled: false, reason: "before_start" })
    })

    it("unpaid (not captured) and island orders get no roll", async () => {
      const unpaid = await placeOrder({ capture: false })
      expect(await rollForOrder(getContainer(), unpaid.id)).toEqual({ rolled: false, reason: "not_paid" })

      const island = await placeOrder({ to: jersey })
      expect(await rollForOrder(getContainer(), island.id)).toEqual({ rolled: false, reason: "outside_uk" })
    })

    it("a forced roll is refused in production", async () => {
      const order = await placeOrder({ capture: false })
      const payments = await paymentsOf(order.id)
      process.env.DICE_FORCE_ROLL = "6"
      process.env.NODE_ENV = "production"
      try {
        await capturePaymentWorkflow(getContainer()).run({ input: { payment_id: payments[0].id } })
        await expect(rollForOrder(getContainer(), order.id)).rejects.toThrow(/production/)
      } finally {
        process.env.NODE_ENV = savedEnv.NODE_ENV ?? "test"
        delete process.env.DICE_FORCE_ROLL
      }
      await wait(500)
      // Nothing was stored, so a fair roll can still be made for this order.
      const roll = await findRoll(getContainer(), order.id)
      expect(roll === null || roll.forced === false).toBe(true)
    })

    describe("GET /store/dice/:order_id", () => {
      it("returns the roll only to the buyer, in the storefront's shape (pence)", async () => {
        process.env.DICE_FORCE_ROLL = "6"
        const order = await placeOrder()

        const wrong = await api
          .get(`/store/dice/${order.id}`, { headers: { ...headers.headers, "x-order-email": "someone@else.com" } })
          .catch((e: any) => e.response)
        expect(wrong.status).toBe(404)
        expect(wrong.data.code).toBe("not_found")

        const missing = await api.get(`/store/dice/${order.id}`, headers).catch((e: any) => e.response)
        expect(missing.status).toBe(404)

        const noKey = await api
          .get(`/store/dice/${order.id}`, { headers: { "x-order-email": EMAIL } })
          .catch((e: any) => e.response)
        expect(noKey.status).toBeGreaterThanOrEqual(400)

        const { status, data } = await api.get(`/store/dice/${order.id}`, {
          headers: { ...headers.headers, "x-order-email": "Buyer@Example.com " },
        })
        expect(status).toBe(200)
        expect(Object.keys(data).sort()).toEqual(["created_at", "order_id", "refund_amount", "roll", "status", "won"])
        expect(data).toMatchObject({ order_id: order.id, roll: 6, won: true, refund_amount: 2400 })
        expect(["refund_pending", "refunded"]).toContain(data.status)
        expect(new Date(data.created_at).getTime()).toBeGreaterThan(Date.now() - 600_000)

        await settle(order.id)
        const { data: later } = await api.get(`/store/dice/${order.id}?email=${encodeURIComponent(EMAIL)}`, headers)
        expect(later).toMatchObject({ roll: 6, status: "refunded", refund_amount: 2400, created_at: data.created_at })
      })

      it("says not_rolled (with a reason) for the buyer's ineligible order", async () => {
        const island = await placeOrder({ to: jersey })
        const res = await api
          .get(`/store/dice/${island.id}`, { headers: { ...headers.headers, "x-order-email": EMAIL } })
          .catch((e: any) => e.response)
        expect(res.status).toBe(404)
        expect(res.data).toMatchObject({ code: "not_rolled", reason: "outside_uk" })
      })
    })
  },
})
