/**
 * Product feeds for Meta Commerce Manager (CSV) and Google Merchant Center (RSS 2.0 XML),
 * built on src/lib/feed.ts so every channel reads the same mapping (D-028).
 *
 * Field names: Meta catalogue "data feed" fields and Google's product data specification
 * (support.google.com/merchants/answer/7052112). Both re-verify before go-live (checked 2026-12-06 from
 * the existing feed.ts mapping; official pages not re-read here).
 *
 * Items that can't list (no image, price or SKU) are left out of the feed and listed in the
 * validation report instead, so a platform never receives a broken item.
 */
import { blockingGaps, FeedItem, feedItems, FeedProductInput } from "../../../lib/feed"

/**
 * Google product taxonomy paths by product handle. Override per product with
 * `product.metadata.google_product_category`. Re-check paths against
 * google.com/basepages/producttype/taxonomy.en-GB.txt before go-live.
 */
export const GOOGLE_CATEGORY_BY_HANDLE: Record<string, string> = {
  "silk-sleep-set": "Home & Garden > Linens & Bedding > Bedding > Pillowcases & Shams",
  "silk-pillowcase": "Home & Garden > Linens & Bedding > Bedding > Pillowcases & Shams",
  "silk-pillowcase-pair": "Home & Garden > Linens & Bedding > Bedding > Pillowcases & Shams",
  "contoured-eye-mask": "Health & Beauty > Personal Care > Sleeping Aids > Eye Masks",
  "silk-scrunchies": "Apparel & Accessories > Clothing Accessories > Hair Accessories",
}

export type ChannelFeedItem = FeedItem & { google_product_category: string | null; product_title: string }

export type FeedProduct = FeedProductInput & { status?: string; sales_channels?: { name: string }[] | null }

/** Only published products that are in the given sales channel. */
export function feedableProducts(products: FeedProduct[], channel: string): FeedProduct[] {
  return products.filter(
    (p) => (p.status ?? "published") === "published" && (p.sales_channels ?? []).some((c) => c?.name === channel)
  )
}

export function buildItems(products: FeedProduct[], storefrontUrl: string, brand?: string): ChannelFeedItem[] {
  return products.flatMap((p) => {
    const category = String(p.metadata?.google_product_category ?? GOOGLE_CATEGORY_BY_HANDLE[p.handle] ?? "") || null
    // Optional marketplace title (content/marketplace/listings.md) without changing the store title.
    const title = String(p.metadata?.feed_title ?? "") || p.title
    return feedItems(p, storefrontUrl, brand).map((i) => {
      const missing = category ? i.missing : [...i.missing, "google_product_category"]
      return { ...i, title, product_title: p.title, google_product_category: category, missing }
    })
  })
}

export type FeedReport = {
  generated_at: string
  channel: string
  items_total: number
  items_listable: number
  items_blocked: number
  products: { handle: string; title: string; variants: { id: string; missing: string[]; listable: boolean }[] }[]
}

export function splitListable(items: ChannelFeedItem[]) {
  const blocked = new Set(blockingGaps(items))
  return { listable: items.filter((i) => !blocked.has(i)), blocked: [...blocked] as ChannelFeedItem[] }
}

/** Per product, which fields each variant is missing. `listable` = only the optional GTIN (or nothing) missing. */
export function validationReport(items: ChannelFeedItem[], channel: string, now = new Date()): FeedReport {
  const { listable, blocked } = splitListable(items)
  const byHandle = new Map<string, FeedReport["products"][number]>()
  for (const i of items) {
    const entry = byHandle.get(i.item_group_id) ?? { handle: i.item_group_id, title: i.product_title, variants: [] }
    entry.variants.push({ id: i.id || "(no sku)", missing: i.missing, listable: !blocked.includes(i) })
    byHandle.set(i.item_group_id, entry)
  }
  return {
    generated_at: now.toISOString(),
    channel,
    items_total: items.length,
    items_listable: listable.length,
    items_blocked: blocked.length,
    products: [...byHandle.values()],
  }
}

// ---------- Meta (CSV) ----------

export const META_COLUMNS = [
  "id",
  "title",
  "description",
  "availability",
  "condition",
  "price",
  "link",
  "image_link",
  "additional_image_link",
  "brand",
  "google_product_category",
  "item_group_id",
  "color",
  "size",
  "material",
  "gtin",
  "mpn",
] as const

function csvCell(value: unknown): string {
  const s = value == null ? "" : Array.isArray(value) ? value.join(",") : String(value)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function metaCsv(items: ChannelFeedItem[]): string {
  const rows = items.map((i) => META_COLUMNS.map((c) => csvCell((i as Record<string, unknown>)[c])).join(","))
  return [META_COLUMNS.join(","), ...rows].join("\n") + "\n"
}

// ---------- Google Merchant Center (RSS 2.0 + g: namespace) ----------

function xml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function tag(name: string, value: string | null | undefined): string {
  return value ? `<g:${name}>${xml(value)}</g:${name}>` : ""
}

export function googleXml(items: ChannelFeedItem[], meta: { title: string; link: string }): string {
  const entries = items.map((i) =>
    [
      "<item>",
      tag("id", i.id),
      tag("title", i.title),
      tag("description", i.description),
      tag("link", i.link),
      tag("image_link", i.image_link),
      ...i.additional_image_link.slice(0, 10).map((u) => tag("additional_image_link", u)),
      tag("availability", i.availability.replace(/ /g, "_")), // Google: in_stock / out_of_stock
      tag("price", i.price),
      tag("condition", i.condition),
      tag("brand", i.brand),
      tag("gtin", i.gtin),
      tag("mpn", i.mpn),
      tag("identifier_exists", i.identifier_exists),
      tag("google_product_category", i.google_product_category),
      tag("item_group_id", i.item_group_id),
      tag("color", i.color),
      tag("size", i.size),
      tag("material", i.material),
      "</item>",
    ].join("")
  )
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>` +
    `<title>${xml(meta.title)}</title><link>${xml(meta.link)}</link><description>${xml(meta.title)} product feed</description>\n` +
    entries.join("\n") +
    `\n</channel></rss>\n`
  )
}
