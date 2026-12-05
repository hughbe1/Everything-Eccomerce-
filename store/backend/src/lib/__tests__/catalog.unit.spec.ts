import { catalog, channelMetadata, deliveryCountries, disabledValues, offerDiscount, planCatalog } from "../catalog"

describe("sleep catalogue plan", () => {
  const plan = planCatalog()
  const byHandle = Object.fromEntries(plan.map((p) => [p.handle, p]))
  const colours = (handle: string) => byHandle[handle].options.find((o) => o.title === "Colour")!.values

  it("uses the storefront handles plus the Pair", () => {
    expect(Object.keys(byHandle).sort()).toEqual(
      ["contoured-eye-mask", "silk-pillowcase", "silk-pillowcase-pair", "silk-scrunchies", "silk-sleep-set"].sort()
    )
  })

  it("launches the Silk Sleep Set in 4 colours x 2 sizes (D-023)", () => {
    expect(byHandle["silk-sleep-set"].options).toEqual([
      { title: "Colour", values: ["Champagne", "Midnight", "Mist", "Oat"] },
      { title: "Pillow size", values: ["Standard", "King"] },
    ])
    expect(byHandle["silk-sleep-set"].variants).toHaveLength(8)
    expect(disabledValues()).toEqual([])
  })

  it("pillowcase and Pair match every set colour; mask and scrunchies stay at 2", () => {
    expect(colours("silk-pillowcase")).toEqual(colours("silk-sleep-set"))
    expect(colours("silk-pillowcase-pair")).toEqual(colours("silk-sleep-set"))
    expect(colours("contoured-eye-mask")).toEqual(["Champagne", "Midnight"])
    expect(colours("silk-scrunchies")).toEqual(["Champagne", "Midnight"])
  })

  it("prices from the data file", () => {
    expect(byHandle["silk-sleep-set"].variants.every((v) => v.price_gbp === 59)).toBe(true)
    expect(byHandle["silk-pillowcase"].price_gbp).toBe(39)
    expect(byHandle["silk-pillowcase-pair"].price_gbp).toBe(69)
    expect(byHandle["contoured-eye-mask"].price_gbp).toBe(24)
    expect(byHandle["silk-scrunchies"].price_gbp).toBe(15)
  })

  it("the Pair is a kit of 2 single pillowcases (D-024)", () => {
    expect(byHandle["silk-pillowcase-pair"].kit).toEqual({ handle: "silk-pillowcase", quantity: 2 })
  })

  it("the add-on makes a second pillowcase £29 with a set (D-024)", () => {
    const [addon] = catalog.offers
    expect(addon).toMatchObject({ buy_handle: "silk-sleep-set", get_handle: "silk-pillowcase", price_gbp: 29 })
    expect(offerDiscount(catalog, addon)).toBe(10)
  })

  it("does not seed the later tests (two sets £110, Complete Set £79)", () => {
    const prices = catalog.products.map((p) => p.price_gbp)
    expect(prices).not.toContain(110)
    expect(prices).not.toContain(79)
  })

  it("has unique SKUs and storefront-compatible variant ids", () => {
    const skus = plan.flatMap((p) => p.variants.map((v) => v.sku))
    expect(new Set(skus).size).toBe(skus.length)
    expect(byHandle["silk-sleep-set"].variants.map((v) => v.storefront_id)).toContain("silk-sleep-set--champagne-standard")
  })

  it("free delivery from £35 (D-022), £3.95 placeholder rate in every zone", () => {
    expect(catalog.delivery.free_delivery_threshold_gbp).toBe(35)
    expect(catalog.delivery.zones.every((z) => z.price_gbp === 3.95)).toBe(true)
  })

  it("delivers to the whole UK, Channel Islands and Isle of Man (D-026)", () => {
    expect(deliveryCountries().sort()).toEqual(["gb", "gg", "im", "je"])
    expect(catalog.delivery.zones.map((z) => z.code)).toEqual(["gb", "je", "gg", "im"])
  })

  it("launch date 5 Jan 2027 (D-025); dice dates stay open", () => {
    expect(channelMetadata()).toMatchObject({
      launch_date: "2027-01-05",
      dice_roll: { enabled: true, starts_at: null, ends_at: null },
    })
  })

  it("keeps the owner's 'Most chosen' badge (D-027, compliance check pending)", () => {
    expect(catalog.products.find((p) => p.handle === "silk-sleep-set")!.badge).toBe("Most chosen")
  })
})
