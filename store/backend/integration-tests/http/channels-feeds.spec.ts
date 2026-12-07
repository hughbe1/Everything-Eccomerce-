import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { seedStore } from "../../src/lib/seed-store"
import { planCatalog } from "../../src/lib/catalog"

jest.setTimeout(240 * 1000)

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    const env = { ...process.env }
    beforeEach(async () => {
      await seedStore(getContainer())
    })
    afterEach(() => {
      process.env = { ...env }
    })

    describe("product feeds (D-028)", () => {
      it("are off by default", async () => {
        delete process.env.FEEDS_ENABLED
        const res = await api.get("/feeds/meta.csv").catch((e: any) => e.response)
        expect(res.status).toBe(404)
      })

      it("need the token when one is set", async () => {
        process.env.FEEDS_ENABLED = "true"
        process.env.FEED_TOKEN = "feed-test-token"
        const res = await api.get("/feeds/google.xml?token=wrong").catch((e: any) => e.response)
        expect(res.status).toBe(401)
        const ok = await api.get("/feeds/google.xml?token=feed-test-token")
        expect(ok.status).toBe(200)
      })

      it("report lists every sleep variant; only image-ready ones reach the feed, at shelf price", async () => {
        process.env.FEEDS_ENABLED = "true"
        process.env.STOREFRONT_URL = "https://shop.example"
        delete process.env.FEED_TOKEN

        const { data: report } = await api.get("/feeds/report.json")
        const variants = planCatalog().reduce((n, p) => n + p.variants.length, 0)
        expect(report.items_total).toBe(variants)
        expect(report.items_listable).toBe(0) // no product photos yet
        for (const p of report.products) for (const v of p.variants) expect(v.missing).toContain("image_link")

        const empty = await api.get("/feeds/meta.csv")
        expect(empty.data.trim().split("\n")).toHaveLength(1) // header only

        // Give the pillowcase a photo: its variants now list at £39, stock from the sleep channel.
        const products = getContainer().resolve(Modules.PRODUCT)
        const [pillowcase] = await products.listProducts({ handle: "silk-pillowcase" })
        await products.updateProducts(pillowcase.id, { thumbnail: "https://img.example/case.jpg" })

        const { data: csv } = await api.get("/feeds/meta.csv")
        const rows = csv.trim().split("\n").slice(1)
        const caseVariants = planCatalog().find((p) => p.handle === "silk-pillowcase")!.variants.length
        expect(rows).toHaveLength(caseVariants)
        for (const r of rows) {
          expect(r).toMatch(/^SLP-CASE-/)
          expect(r).toContain(",in stock,new,39.00 GBP,https://shop.example/products/silk-pillowcase,https://img.example/case.jpg,")
        }

        const { data: xml } = await api.get("/feeds/google.xml")
        expect((xml.match(/<item>/g) ?? []).length).toBe(caseVariants)
        expect(xml).toContain("<g:price>39.00 GBP</g:price>")
      })
    })
  },
})
