import { catalog, disabledValues, planCatalog } from "../catalog"

describe("sleep catalogue plan", () => {
  const plan = planCatalog()
  const byHandle = Object.fromEntries(plan.map((p) => [p.handle, p]))

  it("uses the storefront handles", () => {
    expect(Object.keys(byHandle).sort()).toEqual(
      ["contoured-eye-mask", "silk-pillowcase", "silk-scrunchies", "silk-sleep-set"].sort()
    )
  })

  it("seeds Champagne and Midnight only; Mist and Oat stay in the file but off", () => {
    expect(byHandle["silk-sleep-set"].options).toEqual([
      { title: "Colour", values: ["Champagne", "Midnight"] },
      { title: "Pillow size", values: ["Standard", "King"] },
    ])
    expect(disabledValues()).toEqual(expect.arrayContaining(["Mist", "Oat"]))
    const allValues = plan.flatMap((p) => p.variants.flatMap((v) => Object.values(v.options)))
    expect(allValues).not.toContain("Mist")
    expect(allValues).not.toContain("Oat")
  })

  it("prices from the data file", () => {
    expect(byHandle["silk-sleep-set"].variants.every((v) => v.price_gbp === 59)).toBe(true)
    expect(byHandle["silk-pillowcase"].price_gbp).toBe(39)
    expect(byHandle["contoured-eye-mask"].price_gbp).toBe(24)
    expect(byHandle["silk-scrunchies"].price_gbp).toBe(15)
  })

  it("builds 2x2 variants for sets with storefront-compatible ids and unique SKUs", () => {
    const set = byHandle["silk-sleep-set"]
    expect(set.variants).toHaveLength(4)
    expect(set.variants.map((v) => v.storefront_id)).toContain("silk-sleep-set--champagne-standard")
    const skus = plan.flatMap((p) => p.variants.map((v) => v.sku))
    expect(new Set(skus).size).toBe(skus.length)
  })

  it("does not seed the pending offers (two sets £110, pair £69, add-on £29)", () => {
    const prices = catalog.products.map((p) => p.price_gbp)
    expect(prices).not.toEqual(expect.arrayContaining([110]))
    expect(prices).not.toContain(69)
    expect(prices).not.toContain(29)
  })

  it("defaults free delivery to £35 and Tracked 48 to £3.95", () => {
    expect(catalog.delivery.free_delivery_threshold_gbp).toBe(35)
    expect(catalog.delivery.price_gbp).toBe(3.95)
  })
})
