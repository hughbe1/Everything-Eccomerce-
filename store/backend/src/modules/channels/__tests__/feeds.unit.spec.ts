import { buildItems, feedableProducts, googleXml, metaCsv, META_COLUMNS, splitListable, validationReport } from "../lib/feeds"
import { feedConfig } from "../lib/flags"

const variant = (sku: string, colour: string, qty: number) => ({
  sku,
  ean: null,
  options: [
    { value: colour, option: { title: "Colour" } },
    { value: "Standard", option: { title: "Pillow size" } },
  ],
  calculated_price: { calculated_amount: 39, currency_code: "gbp" },
  inventory_quantity: qty,
})

const withImage = {
  handle: "silk-pillowcase",
  title: "Silk Pillowcase",
  description: 'Silk, "22 momme", both sides',
  material: "100% mulberry silk, 22 momme",
  thumbnail: "https://img/main.jpg",
  images: [{ url: "https://img/main.jpg", rank: 0 }, { url: "https://img/2.jpg", rank: 1 }],
  metadata: { condition: "new" },
  status: "published",
  sales_channels: [{ name: "sleep" }, { name: "sleep-tiktok-shop" }],
  variants: [variant("SLP-CASE-MIST-STAN", "Mist", 3), variant("SLP-CASE-OAT-STAN", "Oat & Co", 0)],
}
const noImage = { ...withImage, handle: "contoured-eye-mask", title: "Eye Mask", thumbnail: null, images: [], variants: [variant("SLP-MASK-CHAM", "Champagne", 5)] }
const draft = { ...withImage, handle: "draft-thing", status: "draft" }
const otherStore = { ...withImage, handle: "studio-mat", sales_channels: [{ name: "studio" }] }

describe("feeds (D-028)", () => {
  it("keeps only published products in the sleep channel", () => {
    const kept = feedableProducts([withImage, noImage, draft, otherStore] as any, "sleep").map((p) => p.handle)
    expect(kept).toEqual(["silk-pillowcase", "contoured-eye-mask"])
  })

  it("leaves items without an image out of the feed and reports why", () => {
    const items = buildItems([withImage, noImage] as any, "https://shop.example", "Evenfall")
    const { listable, blocked } = splitListable(items)
    expect(listable.map((i) => i.id)).toEqual(["SLP-CASE-MIST-STAN", "SLP-CASE-OAT-STAN"])
    expect(blocked.map((i) => i.id)).toEqual(["SLP-MASK-CHAM"])

    const report = validationReport(items, "sleep", new Date("2026-12-06T00:00:00Z"))
    expect(report).toMatchObject({ channel: "sleep", items_total: 3, items_listable: 2, items_blocked: 1 })
    const mask = report.products.find((p) => p.handle === "contoured-eye-mask")!
    expect(mask.variants[0]).toEqual({ id: "SLP-MASK-CHAM", listable: false, missing: ["image_link", "gtin (optional with brand + mpn)"] })
  })

  it("flags a missing Google category for unknown products", () => {
    const [item] = buildItems([{ ...withImage, handle: "new-thing" }] as any, "https://shop.example")
    expect(item.missing).toContain("google_product_category")
  })

  it("writes Meta CSV with the shelf price and escapes quotes and commas", () => {
    const csv = metaCsv(splitListable(buildItems([withImage] as any, "https://shop.example", "Evenfall")).listable)
    const [header, first, second] = csv.trim().split("\n")
    expect(header).toBe(META_COLUMNS.join(","))
    expect(first).toContain("SLP-CASE-MIST-STAN,Silk Pillowcase,")
    expect(first).toContain('"Silk, ""22 momme"", both sides"')
    expect(first).toContain(",in stock,new,39.00 GBP,https://shop.example/products/silk-pillowcase,https://img/main.jpg,https://img/2.jpg,Evenfall,")
    expect(second).toContain(",out of stock,")
  })

  it("writes Google XML with g: fields, in_stock/out_of_stock and escaped text", () => {
    const x = googleXml(buildItems([withImage] as any, "https://shop.example", "Evenfall"), { title: "Evenfall", link: "https://shop.example" })
    expect(x).toContain('xmlns:g="http://base.google.com/ns/1.0"')
    expect(x).toContain("<g:id>SLP-CASE-MIST-STAN</g:id>")
    expect(x).toContain("<g:availability>in_stock</g:availability>")
    expect(x).toContain("<g:availability>out_of_stock</g:availability>")
    expect(x).toContain("<g:price>39.00 GBP</g:price>")
    expect(x).toContain("<g:identifier_exists>no</g:identifier_exists>")
    expect(x).toContain("<g:color>Oat &amp; Co</g:color>")
    expect(x).toContain("<g:google_product_category>Home &amp; Garden &gt; Linens &amp; Bedding")
    expect(x).not.toContain("<g:gtin>")
  })

  it("uses metadata.feed_title for marketplace titles", () => {
    const [item] = buildItems([{ ...withImage, metadata: { feed_title: "Evenfall 22 Momme Mulberry Silk Pillowcase, Zip" } }] as any, "https://s")
    expect(item.title).toBe("Evenfall 22 Momme Mulberry Silk Pillowcase, Zip")
  })

  it("is off by default", () => {
    expect(feedConfig({}).enabled).toBe(false)
    expect(feedConfig({ FEEDS_ENABLED: "true", FEED_TOKEN: "abc" })).toMatchObject({ enabled: true, token: "abc", channel: "sleep" })
  })
})
