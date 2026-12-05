import { blockingGaps, feedItems } from "../feed"
import { catalog, marketplaceChannelMetadata, planCatalog } from "../catalog"

describe("catalogue is feed-ready (D-028)", () => {
  it("every product has material, condition and stable SKUs", () => {
    for (const p of catalog.products) expect(p.material).toMatch(/silk/)
    expect(catalog.feed.condition).toBe("new")
    const skus = planCatalog().flatMap((p) => p.variants.map((v) => v.sku))
    for (const sku of skus) expect(sku).toMatch(/^SLP-[A-Z]+(-[A-Z0-9]+)*$/)
  })

  it("TikTok Shop channel is a placeholder with the dice roll off (D-031 proposed)", () => {
    const [tiktok] = catalog.marketplace_channels
    expect(tiktok.name).toBe("sleep-tiktok-shop")
    expect(marketplaceChannelMetadata(catalog, tiktok)).toMatchObject({
      store: "sleep",
      source: "tiktok_shop",
      dice_roll: { enabled: false },
    })
  })
})

describe("feedItems", () => {
  const product = {
    handle: "silk-pillowcase",
    title: "Silk Pillowcase",
    description: "A pillowcase.",
    material: "100% mulberry silk, 22 momme",
    thumbnail: "https://img/1.jpg",
    images: [
      { url: "https://img/2.jpg", rank: 1 },
      { url: "https://img/1.jpg", rank: 0 },
    ],
    metadata: { condition: "new" },
    variants: [
      {
        sku: "SLP-CASE-MIST-KING",
        ean: "5012345678900",
        options: [
          { value: "Mist", option: { title: "Colour" } },
          { value: "King", option: { title: "Pillow size" } },
        ],
        calculated_price: { calculated_amount: 39, currency_code: "gbp" },
        inventory_quantity: 0,
      },
    ],
  }

  it("maps to Meta catalogue fields", () => {
    const [item] = feedItems(product, "https://shop.example/", "Evenfall")
    expect(item).toEqual({
      id: "SLP-CASE-MIST-KING",
      item_group_id: "silk-pillowcase",
      title: "Silk Pillowcase",
      description: "A pillowcase.",
      availability: "out of stock",
      condition: "new",
      price: "39.00 GBP",
      link: "https://shop.example/products/silk-pillowcase",
      image_link: "https://img/1.jpg",
      additional_image_link: ["https://img/2.jpg"],
      brand: "Evenfall",
      color: "Mist",
      size: "King",
      material: "100% mulberry silk, 22 momme",
      gtin: "5012345678900",
      mpn: "SLP-CASE-MIST-KING",
      identifier_exists: "yes",
      missing: [],
    })
  })

  it("flags what blocks listing; a missing GTIN alone does not block", () => {
    const noGtin = { ...product, variants: [{ ...product.variants[0], ean: null }] }
    expect(blockingGaps(feedItems(noGtin, "https://shop.example"))).toEqual([])
    const noImage = { ...noGtin, thumbnail: null, images: [] }
    const [gap] = blockingGaps(feedItems(noImage, "https://shop.example"))
    expect(gap.missing).toContain("image_link")
  })
})
