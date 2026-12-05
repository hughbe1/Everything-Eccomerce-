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
  options: string[]
  stock_per_variant: number
  metadata?: Record<string, unknown>
}

export type Catalog = {
  sales_channel: string
  pillar: string
  delivery: {
    name: string
    description: string
    price_gbp: number
    free_delivery_threshold_gbp: number
  }
  option_values: Record<string, OptionValue[]>
  products: CatalogProduct[]
}

export const catalog = raw as unknown as Catalog

export type VariantPlan = {
  title: string
  sku: string
  options: Record<string, string>
  price_gbp: number
  /** Same id the storefront mock catalog used, so the swap can map 1:1. */
  storefront_id: string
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
  const options = p.options.map((title) => ({
    title,
    values: enabledValues(c, title).map((v) => v.value),
  }))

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
    }
  })

  return { ...p, options, variants }
}

export function planCatalog(c: Catalog = catalog): ProductPlan[] {
  return c.products.map((p) => planProduct(c, p))
}

/** Option values that exist in the data file but are switched off (e.g. Mist, Oat). */
export function disabledValues(c: Catalog = catalog): string[] {
  return Object.values(c.option_values)
    .flat()
    .filter((v) => !v.enabled)
    .map((v) => v.value)
}
