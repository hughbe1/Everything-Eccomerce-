import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { seedStore, SeedResult } from "../../src/lib/seed-store"
import { applySettings } from "../../src/lib/apply-settings"
import { catalog, Catalog, planCatalog } from "../../src/lib/catalog"
import { feedItems } from "../../src/lib/feed"

jest.setTimeout(240 * 1000)

const STRIPE_KEY = process.env.STRIPE_API_KEY || ""
const stripeTest = STRIPE_KEY.startsWith("sk_test_") ? it : it.skip

const address = {
  first_name: "Test",
  last_name: "Buyer",
  address_1: "1 Test Street",
  city: "London",
  postal_code: "SW1A 1AA",
  country_code: "gb",
}

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let seed: SeedResult
    let headers: { headers: Record<string, string> }

    beforeEach(async () => {
      seed = await seedStore(getContainer())
      headers = { headers: { "x-publishable-api-key": seed.publishableKey } }
    })

    async function variantId(handle: string, options: Record<string, string>) {
      const planned = planCatalog()
        .find((p) => p.handle === handle)!
        .variants.find((v) => Object.entries(options).every(([k, val]) => v.options[k] === val))!
      const { data } = await api.get(`/store/products?handle=${handle}&fields=variants.id,variants.sku`, headers)
      return data.products[0].variants.find((v: any) => v.sku === planned.sku).id as string
    }

    async function cartWith(items: { variant_id: string; quantity: number }[], to: typeof address = address) {
      const { data } = await api.post(
        "/store/carts",
        { region_id: seed.regionId, email: "buyer@example.com", items, shipping_address: to, billing_address: to },
        headers
      )
      const cartId = data.cart.id
      const { data: so } = await api.get(`/store/shipping-options?cart_id=${cartId}`, headers)
      expect(so.shipping_options).toHaveLength(1)
      const option = so.shipping_options[0]
      await api.post(`/store/carts/${cartId}/shipping-methods`, { option_id: option.id }, headers)
      return { cartId, option }
    }

    async function pay(cartId: string, providerId: string) {
      const { data: pc } = await api.post("/store/payment-collections", { cart_id: cartId }, headers)
      const { data } = await api.post(
        `/store/payment-collections/${pc.payment_collection.id}/payment-sessions`,
        { provider_id: providerId },
        headers
      )
      return data.payment_collection
    }

    describe("seed", () => {
      it("creates the UK region, 0% tax-inclusive VAT, channels, catalogue and B2B stub", async () => {
        const container = getContainer()
        const query = container.resolve(ContainerRegistrationKeys.QUERY)

        const { data: regions } = await query.graph({
          entity: "region",
          fields: ["name", "currency_code", "countries.iso_2", "payment_providers.id"],
        })
        expect(regions).toHaveLength(1)
        expect(regions[0]).toMatchObject({ name: "United Kingdom", currency_code: "gbp" })
        expect(regions[0].countries!.map((c: any) => c.iso_2).sort()).toEqual(["gb", "gg", "im", "je"])

        const prefs = await container
          .resolve(Modules.PRICING)
          .listPricePreferences({ attribute: "region_id", value: [seed.regionId] })
        expect(prefs[0].is_tax_inclusive).toBe(true)

        const taxRates = await container.resolve(Modules.TAX).listTaxRates({})
        expect(taxRates.map((r) => r.rate)).toEqual([0, 0, 0, 0])

        const channels = await container.resolve(Modules.SALES_CHANNEL).listSalesChannels({
          name: ["sleep", "studio", "ritual"],
        })
        const sleep = channels.find((c) => c.name === "sleep")!
        expect(sleep.metadata).toMatchObject({
          launch_date: "2027-01-05",
          dice_roll: { enabled: true, starts_at: null, ends_at: null },
          pillar: "rest",
        })
        const disabled = Object.fromEntries(channels.map((c) => [c.name, c.is_disabled]))
        // (sleep-tiktok-shop is checked in the multi-channel tests)
        expect(disabled).toEqual({ sleep: false, studio: true, ritual: true })

        const { data: products } = await api.get(
          "/store/products?fields=handle,variants.id,variants.calculated_price,tags.value,options.title,options.values.value&region_id=" +
            seed.regionId,
          headers
        )
        const byHandle = Object.fromEntries(products.products.map((p: any) => [p.handle, p]))
        expect(Object.keys(byHandle).sort()).toEqual(
          ["contoured-eye-mask", "silk-pillowcase", "silk-pillowcase-pair", "silk-scrunchies", "silk-sleep-set"]
        )
        expect(byHandle["silk-sleep-set"].variants).toHaveLength(8)
        expect(byHandle["silk-pillowcase-pair"].variants[0].calculated_price.calculated_amount).toBe(69)
        expect(byHandle["silk-sleep-set"].variants[0].calculated_price.calculated_amount).toBe(59)
        expect(byHandle["silk-scrunchies"].variants[0].calculated_price.calculated_amount).toBe(15)
        const colours = byHandle["silk-sleep-set"].options.find((o: any) => o.title === "Colour")
        expect(colours.values.map((v: any) => v.value).sort()).toEqual(["Champagne", "Midnight", "Mist", "Oat"])
        expect(byHandle["silk-sleep-set"].tags.map((t: any) => t.value)).toEqual(["pillar:rest"])

        const { data: groups } = await query.graph({ entity: "customer_group", fields: ["name"] })
        expect(groups.map((g: any) => g.name)).toContain("B2B: studios")
        const { data: priceLists } = await query.graph({ entity: "price_list", fields: ["title", "status"] })
        expect(priceLists).toEqual([expect.objectContaining({ title: "Studio trade prices (stub)", status: "draft" })])

        const { data: promos } = await query.graph({
          entity: "promotion",
          fields: ["code", "status", "is_automatic", "application_method.value"],
        })
        expect(promos).toEqual([
          expect.objectContaining({ code: "SLEEP-ADDON-PILLOWCASE", status: "active", is_automatic: true }),
        ])

        const again = await seedStore(container)
        expect(again.skipped).toBe(true)
      })
    })

    describe("checkout (test mode, manual payment provider)", () => {
      it("Silk Sleep Set £59: free delivery, 0% VAT, order placed", async () => {
        const set = await variantId("silk-sleep-set", { Colour: "Midnight", "Pillow size": "King" })
        const { cartId, option } = await cartWith([{ variant_id: set, quantity: 1 }])
        expect(option.amount).toBe(0)

        await pay(cartId, "pp_system_default")
        const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
        expect(data.type).toBe("order")
        expect(data.order.total).toBe(59)
        expect(data.order.shipping_total).toBe(0)
        expect(data.order.tax_total).toBe(0)
        expect(data.order.currency_code).toBe("gbp")
      })

      it("Eye mask alone £24: Tracked 48 £3.95 is charged", async () => {
        const mask = await variantId("contoured-eye-mask", { Colour: "Champagne" })
        const { cartId, option } = await cartWith([{ variant_id: mask, quantity: 1 }])
        expect(option.amount).toBe(3.95)

        await pay(cartId, "pp_system_default")
        const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
        expect(data.type).toBe("order")
        expect(data.order.total).toBe(27.95)
      })

      it("free-delivery threshold is one setting: moving it to £50 charges postage on a £39 pillowcase", async () => {
        const raised: Catalog = { ...catalog, delivery: { ...catalog.delivery, free_delivery_threshold_gbp: 50 } }
        await applySettings(getContainer(), raised)
        const pillowcase = await variantId("silk-pillowcase", { Colour: "Champagne", "Pillow size": "Standard" })
        const { option } = await cartWith([{ variant_id: pillowcase, quantity: 1 }])
        expect(option.amount).toBe(3.95)

        await applySettings(getContainer(), catalog)
        const { option: atDefault } = await cartWith([{ variant_id: pillowcase, quantity: 1 }])
        expect(atDefault.amount).toBe(0)
      })
    })

    describe("multi-channel readiness (D-028)", () => {
      it("adds an inactive sleep-tiktok-shop channel with the dice roll off; storefront key stays sleep-only", async () => {
        const container = getContainer()
        const query = container.resolve(ContainerRegistrationKeys.QUERY)
        const [tiktok] = await container.resolve(Modules.SALES_CHANNEL).listSalesChannels({ name: "sleep-tiktok-shop" })
        expect(tiktok.is_disabled).toBe(true)
        expect(tiktok.metadata).toMatchObject({ store: "sleep", source: "tiktok_shop", dice_roll: { enabled: false } })

        const { data: products } = await query.graph({
          entity: "product",
          fields: ["handle", "sales_channels.name"],
        })
        for (const p of products as any[]) {
          expect(p.sales_channels.map((c: any) => c.name).sort()).toEqual(["sleep", "sleep-tiktok-shop"])
        }

        const { data: keys } = await query.graph({
          entity: "api_key",
          fields: ["token", "sales_channels.name"],
          filters: { token: seed.publishableKey },
        })
        expect((keys[0] as any).sales_channels.map((c: any) => c.name)).toEqual(["sleep"])
      })

      it("seeded products carry every feed field; only images and GTINs are still to come", async () => {
        const { data } = await api.get(
          `/store/products?region_id=${seed.regionId}&fields=handle,title,description,material,thumbnail,metadata,*images,variants.sku,variants.ean,variants.barcode,*options,*variants.options,variants.calculated_price`,
          headers
        )
        const items = data.products.flatMap((p: any) => feedItems(p, "https://shop.example"))
        expect(items).toHaveLength(planCatalog().reduce((n, p) => n + p.variants.length, 0))
        for (const item of items) {
          expect(item.id).toMatch(/^SLP-/)
          expect(item.brand).toBe("Evenfall")
          expect(item.condition).toBe("new")
          expect(item.material).toMatch(/silk/)
          expect(item.color).toBeTruthy()
          expect(item.price).toMatch(/^\d+\.\d{2} GBP$/)
          expect(item.missing.sort()).toEqual(["gtin (optional with brand + mpn)", "image_link"])
        }
        const set = items.find((i: any) => i.id === "SLP-SET-MIST-KING")
        expect(set).toMatchObject({ color: "Mist", size: "King", price: "59.00 GBP", item_group_id: "silk-sleep-set" })
      })
    })

    describe("delivery area (D-026)", () => {
      const islands = [
        { country_code: "je", city: "St Helier", postal_code: "JE2 3AB" },
        { country_code: "gg", city: "St Peter Port", postal_code: "GY1 1AA" },
        { country_code: "im", city: "Douglas", postal_code: "IM1 1AA" },
      ]

      it.each(islands)("delivers to $country_code: £3.95 under £35, free from £35, order places", async (place) => {
        const to = { ...address, ...place }
        const mask = await variantId("contoured-eye-mask", { Colour: "Midnight" })
        const { option: paid } = await cartWith([{ variant_id: mask, quantity: 1 }], to)
        expect(paid.amount).toBe(3.95)

        const set = await variantId("silk-sleep-set", { Colour: "Champagne", "Pillow size": "King" })
        const { cartId, option } = await cartWith([{ variant_id: set, quantity: 1 }], to)
        expect(option.amount).toBe(0)
        await pay(cartId, "pp_system_default")
        const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
        expect(data.type).toBe("order")
        expect(data.order.total).toBe(59)
      })

      it("Northern Ireland (BT postcode) uses the UK zone", async () => {
        const to = { ...address, city: "Belfast", postal_code: "BT1 1AA" }
        const mask = await variantId("contoured-eye-mask", { Colour: "Midnight" })
        const { option } = await cartWith([{ variant_id: mask, quantity: 1 }], to)
        expect(option.amount).toBe(3.95)
      })

      it("each zone's rate is its own setting", async () => {
        const jersey = { ...catalog.delivery.zones.find((z) => z.code === "je")!, price_gbp: 6.5 }
        const changed: Catalog = {
          ...catalog,
          delivery: { ...catalog.delivery, zones: catalog.delivery.zones.map((z) => (z.code === "je" ? jersey : z)) },
        }
        await applySettings(getContainer(), changed)
        const mask = await variantId("contoured-eye-mask", { Colour: "Midnight" })
        const { option: je } = await cartWith([{ variant_id: mask, quantity: 1 }], { ...address, ...islands[0] })
        expect(je.amount).toBe(6.5)
        const { option: gb } = await cartWith([{ variant_id: mask, quantity: 1 }])
        expect(gb.amount).toBe(3.95)
      })
    })

    describe("launch offers (D-024)", () => {
      async function totals(items: { variant_id: string; quantity: number }[]) {
        const { cartId } = await cartWith(items)
        const { data } = await api.get(`/store/carts/${cartId}?fields=item_total,discount_total,total,shipping_total`, headers)
        return { cartId, cart: data.cart }
      }

      it("Silk Sleep Set + second pillowcase: the pillowcase costs £29", async () => {
        const set = await variantId("silk-sleep-set", { Colour: "Mist", "Pillow size": "Standard" })
        const caseV = await variantId("silk-pillowcase", { Colour: "Mist", "Pillow size": "Standard" })
        const { cartId, cart } = await totals([
          { variant_id: set, quantity: 1 },
          { variant_id: caseV, quantity: 1 },
        ])
        expect(cart.discount_total).toBe(10)
        expect(cart.total).toBe(88)

        await pay(cartId, "pp_system_default")
        const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
        expect(data.type).toBe("order")
        expect(data.order.total).toBe(88)
      })

      it("one add-on price per set: 1 set + 2 pillowcases = £59 + £29 + £39", async () => {
        const set = await variantId("silk-sleep-set", { Colour: "Oat", "Pillow size": "King" })
        const caseV = await variantId("silk-pillowcase", { Colour: "Oat", "Pillow size": "King" })
        const { cart } = await totals([
          { variant_id: set, quantity: 1 },
          { variant_id: caseV, quantity: 2 },
        ])
        expect(cart.total).toBe(127)
      })

      it("two sets + two pillowcases: both pillowcases at £29", async () => {
        const set = await variantId("silk-sleep-set", { Colour: "Champagne", "Pillow size": "Standard" })
        const caseV = await variantId("silk-pillowcase", { Colour: "Champagne", "Pillow size": "Standard" })
        const { cart } = await totals([
          { variant_id: set, quantity: 2 },
          { variant_id: caseV, quantity: 2 },
        ])
        expect(cart.total).toBe(176)
      })

      it("a pillowcase on its own stays £39", async () => {
        const caseV = await variantId("silk-pillowcase", { Colour: "Champagne", "Pillow size": "Standard" })
        const { cart } = await totals([{ variant_id: caseV, quantity: 1 }])
        expect(cart.discount_total).toBe(0)
        expect(cart.total).toBe(39)
      })

      it("Pillowcase Pair £69 draws 2 single pillowcases from stock", async () => {
        const container = getContainer()
        const query = container.resolve(ContainerRegistrationKeys.QUERY)
        const pair = await variantId("silk-pillowcase-pair", { Colour: "Midnight", "Pillow size": "King" })
        const single = planCatalog().find((p) => p.handle === "silk-pillowcase")!
          .variants.find((v) => v.options.Colour === "Midnight" && v.options["Pillow size"] === "King")!

        const reserved = async () => {
          const { data } = await query.graph({
            entity: "inventory_item",
            fields: ["sku", "reserved_quantity"],
            filters: { sku: single.sku },
          })
          return data[0].reserved_quantity as number
        }
        expect(await reserved()).toBe(0)

        const { cartId } = await cartWith([{ variant_id: pair, quantity: 1 }])
        await pay(cartId, "pp_system_default")
        const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
        expect(data.type).toBe("order")
        expect(data.order.total).toBe(69)
        expect(await reserved()).toBe(2)
      })
    })

    describe("checkout with Stripe (test mode, needs STRIPE_API_KEY=sk_test_...)", () => {
      stripeTest("pays with Stripe's test card and places the order", async () => {
        const set = await variantId("silk-sleep-set", { Colour: "Champagne", "Pillow size": "Standard" })
        const { cartId } = await cartWith([{ variant_id: set, quantity: 1 }])
        const collection = await pay(cartId, "pp_stripe_stripe")
        const intentId = collection.payment_sessions[0].data.id as string

        const res = await fetch(`https://api.stripe.com/v1/payment_intents/${intentId}/confirm`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${STRIPE_KEY}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ payment_method: "pm_card_visa", return_url: "http://localhost:8000" }),
        })
        expect(res.ok).toBe(true)

        const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, headers)
        expect(data.type).toBe("order")
        expect(data.order.total).toBe(59)
      })
    })
  },
})
