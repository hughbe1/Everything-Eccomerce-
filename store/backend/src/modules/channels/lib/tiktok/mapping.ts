/**
 * Pure mapping from a TikTok Shop order to what Medusa should do with it
 * (handover/notes/backend.md §3b). No I/O here, so it is tested on recorded fixtures.
 */
import type { TikTokAddress, TikTokOrder } from "./client"

/** Paid orders we import. UNPAID waits; ON_HOLD is paid (TikTok's short buyer-cancel window) and reserves stock early. */
export const IMPORT_STATUSES = new Set([
  "ON_HOLD",
  "AWAITING_SHIPMENT",
  "PARTIALLY_SHIPPING",
  "AWAITING_COLLECTION",
  "IN_TRANSIT",
  "DELIVERED",
  "COMPLETED",
])
export const CANCELLED_STATUS = "CANCELLED"

export type VariantRef = { id: string; title: string }

export type PlannedLine = { variant_id: string; seller_sku: string; title: string; quantity: number; unit_price: number; tiktok_line_item_ids: string[] }

export type OrderPlan =
  | { action: "wait"; reason: string }
  | { action: "cancel"; reason: string }
  | { action: "hold"; reason: string; unknown_skus: string[] }
  | {
      action: "import"
      email: string
      currency_code: string
      items: PlannedLine[]
      shipping_amount: number
      total: number
      address: ReturnType<typeof mapAddress>
      metadata: Record<string, unknown>
    }

const money = (v: string | undefined) => (v ? Math.round(Number(v) * 100) / 100 : 0)

/** TikTok UK addresses carry the town in district_info; fall back to the last address line. */
export function mapAddress(a: TikTokAddress | undefined) {
  const district = (names: string[]) =>
    a?.district_info?.find((d) => names.includes((d.address_level_name ?? "").toLowerCase()))?.address_name
  const [first, ...rest] = (a?.name ?? "").trim().split(/\s+/)
  return {
    first_name: a?.first_name || first || "",
    last_name: a?.last_name || rest.join(" ") || "",
    phone: a?.phone_number || undefined,
    address_1: a?.address_line1 || "",
    address_2: [a?.address_line2, a?.address_line3, a?.address_line4].filter(Boolean).join(", ") || undefined,
    city: district(["city", "town", "post town", "town/city"]) || a?.address_line2 || "",
    province: district(["county", "state", "province"]) || undefined,
    postal_code: a?.postal_code || "",
    country_code: (a?.region_code || "GB").toLowerCase(),
  }
}

export function planOrder(order: TikTokOrder, variantsBySku: Map<string, VariantRef>, alreadyImported: boolean): OrderPlan {
  if (order.status === CANCELLED_STATUS) {
    return alreadyImported ? { action: "cancel", reason: "Cancelled on TikTok Shop" } : { action: "wait", reason: "Cancelled before import" }
  }
  if (alreadyImported) return { action: "wait", reason: `Already imported (TikTok status ${order.status})` }
  if (!IMPORT_STATUSES.has(order.status)) return { action: "wait", reason: `Not paid yet (${order.status})` }

  // Unknown SKU: never guess. Hold the whole order and alert the owner.
  const unknown = [...new Set(order.line_items.map((l) => l.seller_sku ?? "").filter((s) => !variantsBySku.has(s)))]
  if (unknown.length) {
    return { action: "hold", reason: `Unknown seller SKU: ${unknown.map((s) => s || "(blank)").join(", ")}`, unknown_skus: unknown }
  }

  // 202309 returns one line item per unit; group them back into quantities per SKU and price.
  const lines = new Map<string, PlannedLine>()
  for (const l of order.line_items) {
    const sku = l.seller_sku!
    const price = money(l.sale_price ?? l.original_price)
    const key = `${sku}@${price}`
    const v = variantsBySku.get(sku)!
    const line = lines.get(key) ?? { variant_id: v.id, seller_sku: sku, title: l.product_name || v.title, quantity: 0, unit_price: price, tiktok_line_item_ids: [] }
    line.quantity += 1
    line.tiktok_line_item_ids.push(l.id)
    lines.set(key, line)
  }

  const p = order.payment ?? {}
  return {
    action: "import",
    // TikTok may withhold the buyer's real email; a non-routable address keeps Medusa happy and
    // makes sure nothing is ever emailed to TikTok buyers from here (privacy notice: no marketing).
    email: order.buyer_email || `tiktok-${order.id}@marketplace.invalid`,
    currency_code: (p.currency || order.line_items[0]?.currency || "GBP").toLowerCase(),
    items: [...lines.values()],
    shipping_amount: money(p.shipping_fee),
    total: money(p.total_amount),
    address: mapAddress(order.recipient_address),
    metadata: {
      source: "tiktok_shop",
      external_order_id: order.id,
      tiktok_status: order.status,
      paid_externally: true,
      tiktok_payment: p,
      tiktok_line_items: order.line_items.map((l) => ({ id: l.id, seller_sku: l.seller_sku })),
      ...(order.buyer_message ? { buyer_message: order.buyer_message } : {}),
    },
  }
}
