/**
 * Turns data/sleep-products.json into Medusa product input. Pure functions only,
 * so the rules (which colours are on, SKUs, variant titles) are unit-tested
 * without a database.
 */
import raw from "../../data/sleep-products.json"

export type OptionValue = { value: string; enabled: boolean; dimensions?: string }

export type CatalogProduct = {
  handle: string
  title: string
  subtitle: string
  description: string
  sku_prefix: string
  price_gbp: number
  weight_g: number
  material: string
  origin_country: string | null
  hs_code: string | null
  /** Image URLs in display order; the first is the main image. */
  images: string[]
  /** GTIN-13 by SKU (empty until GS1 barcodes exist). */
  gtins: Record<string, string>
  options: string[]
  stock_per_variant: number
  /** Restrict an option to some of its enabled values for this product only. */
  only?: Record<string, string[]>
  /** Kit product (e.g. the Pair): takes `quantity` of the matching variant of `handle` from stock. */
  kit?: { handle: string; quantity: number }
  badge?: string | null
  metadata?: Record<string, unknown>
}

export type Offer = {
  code: string
  type: "addon"
  buy_handle: string
  get_handle: string
  /** What the customer pays for the add-on item. */
  price_gbp: number
  active: boolean
}

export type DeliveryZone = {
  code: string
  name: string
  countries: string[]
  price_gbp: number
  description: string
}

export type MarketplaceChannel = {
  name: string
  description: string
  source: string
}

export type Catalog = {
  sales_channel: string
  pillar: string
  channel: {
    launch_date: string | null
    dice_roll: { enabled: boolean; starts_at: string | null; ends_at: string | null }
  }
  delivery: {
    free_delivery_threshold_gbp: number
    option_name: string
    zones: DeliveryZone[]
  }
  option_values: Record<string, OptionValue[]>
  products: CatalogProduct[]
  offers: Offer[]
  marketplace_channels: MarketplaceChannel[]
  feed: { condition: "new" | "refurbished" | "used"; currency: string }
}

export const catalog = raw as unknown as Catalog

export type VariantPlan = {
  title: string
  sku: string
  options: Record<string, string>
  price_gbp: number
  /** Same id the storefront mock catalog used, so the swap can map 1:1. */
  storefront_id: string
  gtin: string | null
}

export type ProductPlan = Omit<CatalogProduct, "options"> & {
  options: { title: string; values: string[] }[]
  variants: VariantPlan[]
}

export function enabledValues(c: Catalog, optionTitle: string): OptionValue[] {
  const values = c.option_values[optionTitle]
  if (!values) throw new Error(`Unknown option "${optionTitle}" in catalogue`)
  return values.filter((v) => v.enabled)
}

function skuPart(value: string): string {
  return value.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()
}

export function planProduct(c: Catalog, p: CatalogProduct): ProductPlan {
  const options = p.options.map((title) => {
    const only = p.only?.[title]
    const values = enabledValues(c, title)
      .map((v) => v.value)
      .filter((v) => !only || only.includes(v))
    if (!values.length) throw new Error(`${p.handle}: no enabled values for "${title}"`)
    return { title, values }
  })

  const combos = options.reduce<Record<string, string>[]>(
    (acc, opt) => acc.flatMap((combo) => opt.values.map((v) => ({ ...combo, [opt.title]: v }))),
    [{}]
  )

  const variants = combos.map((combo) => {
    const values = Object.values(combo)
    return {
      title: values.join(" / "),
      sku: [p.sku_prefix, ...values.map(skuPart)].join("-"),
      options: combo,
      price_gbp: p.price_gbp,
      storefront_id: `${p.handle}--${values.join("-").toLowerCase()}`,
      gtin: null as string | null,
    }
  })

  for (const v of variants) v.gtin = p.gtins?.[v.sku] ?? null
  const unknown = Object.keys(p.gtins ?? {}).filter((sku) => !variants.some((v) => v.sku === sku))
  if (unknown.length) throw new Error(`${p.handle}: GTINs for unknown SKUs ${unknown.join(", ")}`)
  return { ...p, options, variants }
}

export function planCatalog(c: Catalog = catalog): ProductPlan[] {
  const plans = c.products.map((p) => planProduct(c, p))
  for (const p of plans) {
    if (!p.kit) continue
    const base = plans.find((b) => b.handle === p.kit!.handle)
    if (!base) throw new Error(`${p.handle}: kit product "${p.kit.handle}" not in catalogue`)
    for (const v of p.variants) {
      if (!kitComponent(base, v)) throw new Error(`${p.handle} ${v.title}: no matching ${base.handle} variant`)
    }
  }
  return plans
}

/** The variant of the kit's base product with the same option values. */
export function kitComponent(base: ProductPlan, variant: VariantPlan): VariantPlan | undefined {
  return base.variants.find((b) =>
    Object.entries(variant.options).every(([title, value]) => b.options[title] === value)
  )
}

/** Discount (GBP) per add-on item: normal price of the item minus the add-on price. */
export function offerDiscount(c: Catalog, offer: Offer): number {
  const item = c.products.find((p) => p.handle === offer.get_handle)
  if (!item) throw new Error(`Offer ${offer.code}: unknown product ${offer.get_handle}`)
  const discount = Math.round((item.price_gbp - offer.price_gbp) * 100) / 100
  if (discount <= 0) throw new Error(`Offer ${offer.code}: add-on price must be below ${item.price_gbp}`)
  return discount
}

/** Option values that exist in the data file but are switched off (e.g. Mist, Oat). */
export function disabledValues(c: Catalog = catalog): string[] {
  return Object.values(c.option_values)
    .flat()
    .filter((v) => !v.enabled)
    .map((v) => v.value)
}

/** Every country we deliver to (Medusa region countries), from the delivery zones. */
export function deliveryCountries(c: Catalog = catalog): string[] {
  return [...new Set(c.delivery.zones.flatMap((z) => z.countries))]
}

/**
 * Metadata for a marketplace channel (orders imported from elsewhere, e.g. TikTok Shop).
 * No dice_roll key: the dice roll runs on the own store only (D-031), so a channel
 * without dice settings means "no dice roll".
 */
export function marketplaceChannelMetadata(c: Catalog, m: MarketplaceChannel) {
  return { store: c.sales_channel, pillar: c.pillar, source: m.source }
}

/** Channel metadata the storefront and the dice roll read (launch date, dice dates). */
export function channelMetadata(c: Catalog = catalog) {
  const { launch_date, dice_roll } = c.channel
  return {
    launch_date,
    dice_roll: { enabled: dice_roll.enabled, starts_at: dice_roll.starts_at, ends_at: dice_roll.ends_at },
    pillar: c.pillar,
  }
}
