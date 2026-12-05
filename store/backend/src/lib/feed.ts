/**
 * Maps a Medusa product (as read from the store API or query.graph) to catalogue
 * items in Meta's catalogue field names. TikTok Shop listings use the same data
 * (SKU, GTIN, brand, colour/size, material, ordered images, price).
 *
 * Not a live feed yet: a feed endpoint / sync job is listed as "left" in
 * handover/notes/backend.md. `missing` says what blocks an item from listing.
 */
import { BRAND_NAME } from "./settings"

export type FeedProductInput = {
  handle: string
  title: string
  description: string | null
  material: string | null
  thumbnail: string | null
  images?: { url: string; rank?: number }[] | null
  metadata?: Record<string, unknown> | null
  options?: { id: string; title: string }[] | null
  variants: {
    sku: string | null
    ean?: string | null
    barcode?: string | null
    options?: { value: string; option_id?: string | null; option?: { title: string } | null }[] | null
    calculated_price?: { calculated_amount: number | null; currency_code?: string | null } | null
    inventory_quantity?: number | null
  }[]
}

export type FeedItem = {
  id: string
  item_group_id: string
  title: string
  description: string
  availability: "in stock" | "out of stock"
  condition: string
  price: string
  link: string
  image_link: string | null
  additional_image_link: string[]
  brand: string
  color: string | null
  size: string | null
  material: string | null
  gtin: string | null
  mpn: string
  identifier_exists: "yes" | "no"
  missing: string[]
}

export const COLOUR_OPTION = "Colour"
export const SIZE_OPTION = "Pillow size"

export function feedItems(product: FeedProductInput, storefrontUrl: string, brand = BRAND_NAME): FeedItem[] {
  const images = [...(product.images ?? [])].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).map((i) => i.url)
  const main = product.thumbnail ?? images[0] ?? null
  const condition = String(product.metadata?.condition ?? "new")

  return product.variants.map((v) => {
    const titleOf = (o: { option_id?: string | null; option?: { title: string } | null }) =>
      o.option?.title ?? product.options?.find((po) => po.id === o.option_id)?.title
    const option = (title: string) => v.options?.find((o) => titleOf(o) === title)?.value ?? null
    const amount = v.calculated_price?.calculated_amount
    const currency = (v.calculated_price?.currency_code ?? "gbp").toUpperCase()
    const gtin = v.ean || v.barcode || null
    const missing: string[] = []
    if (!v.sku) missing.push("sku")
    if (amount == null) missing.push("price")
    if (!main) missing.push("image_link")
    if (!product.description) missing.push("description")
    if (!gtin) missing.push("gtin (optional with brand + mpn)")

    return {
      id: v.sku ?? "",
      item_group_id: product.handle,
      title: product.title,
      description: product.description ?? "",
      availability: v.inventory_quantity == null || v.inventory_quantity > 0 ? "in stock" : "out of stock",
      condition,
      price: amount == null ? "" : `${amount.toFixed(2)} ${currency}`,
      link: `${storefrontUrl.replace(/\/$/, "")}/products/${product.handle}`,
      image_link: main,
      additional_image_link: images.filter((u) => u !== main),
      brand,
      color: option(COLOUR_OPTION),
      size: option(SIZE_OPTION),
      material: product.material,
      gtin,
      mpn: v.sku ?? "",
      identifier_exists: gtin ? "yes" : "no",
      missing,
    }
  })
}

/** Items that can't list yet, ignoring the optional GTIN. */
export function blockingGaps(items: FeedItem[]): FeedItem[] {
  return items.filter((i) => i.missing.some((m) => !m.startsWith("gtin")))
}
