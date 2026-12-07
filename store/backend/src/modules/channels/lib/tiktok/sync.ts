/**
 * TikTok Shop <-> Medusa sync (handover/notes/backend.md §3b). Every entry point is a no-op
 * unless TIKTOK_SHOP_ENABLED=true and the credentials are set. No dice on this channel (D-031):
 * imported orders land in `sleep-tiktok-shop`, which has no dice settings.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, getVariantAvailability, Modules } from "@medusajs/framework/utils"
import { cancelOrderWorkflow, createOrderWorkflow, createReservationsWorkflow } from "@medusajs/medusa/core-flows"
import { REGION_NAME } from "../../../../lib/settings"
import { CHANNELS_MODULE } from "../.."
import type ChannelsModuleService from "../../service"
import { tiktokShopConfig, TikTokShopConfig } from "../flags"
import { loadChannelProducts } from "../load-products"
import { Fetch, TikTokOrder, TikTokShopClient } from "./client"
import { withStoredAuth } from "./auth"
import { planOrder, VariantRef } from "./mapping"

const CHANNEL = "tiktok_shop"
const ORDERS_CURSOR = "tiktok_shop.orders.cursor"
const RETURNS_CURSOR = "tiktok_shop.returns.cursor"
const STOCK_PUSHED = "tiktok_shop.stock.pushed"
/** Overlap each catch-up window so an order updated during the previous run is never missed. */
const OVERLAP_S = 5 * 60
const FIRST_RUN_LOOKBACK_S = 24 * 60 * 60

export type OrderResult = { order: string; result: string; reason?: string; medusa_order_id?: string }

export type SyncDeps = { config?: TikTokShopConfig; fetch?: Fetch; now?: () => number }

export function connector(container: MedusaContainer, deps: SyncDeps = {}) {
  // Copy: the stored access token and shop cipher are filled in by ready().
  const config = { ...(deps.config ?? tiktokShopConfig()) }
  const now = deps.now ?? Date.now
  const client = new TikTokShopClient(config, deps.fetch, now)
  const service = container.resolve<ChannelsModuleService>(CHANNELS_MODULE)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  async function alert(kind: string, ref: string | null, message: string) {
    logger.warn(`[tiktok-shop] ${kind}${ref ? ` ${ref}` : ""}: ${message}`)
    await service.alert(CHANNEL, kind, ref, message)
  }

  /** Token + shop cipher from env or the authorisation callback; alerts once if the shop isn't connected. */
  async function ready(): Promise<boolean> {
    Object.assign(config, await withStoredAuth(service, config))
    if (config.accessToken && config.shopCipher) return true
    await alert("not_authorised", null, "TikTok Shop is switched on but the shop isn't authorised yet: open the app's authorisation link (owner checklist step 4).")
    return false
  }

  async function channelInfo() {
    const { data } = await query.graph({
      entity: "sales_channel",
      fields: ["id", "name", "is_disabled", "stock_locations.id"],
      filters: { name: config.channel },
    })
    const channel = data[0] as any
    if (!channel) throw new Error(`Sales channel "${config.channel}" missing (run the seed)`)
    return { id: channel.id as string, disabled: !!channel.is_disabled, locationId: channel.stock_locations?.[0]?.id as string | undefined }
  }

  async function variantsBySku(): Promise<Map<string, VariantRef>> {
    const { data } = await query.graph({
      entity: "product",
      fields: ["title", "sales_channels.name", "variants.id", "variants.sku", "variants.title"],
    })
    const map = new Map<string, VariantRef>()
    for (const p of data as any[]) {
      if (!(p.sales_channels ?? []).some((c: any) => c?.name === config.channel)) continue
      for (const v of p.variants ?? []) if (v.sku) map.set(v.sku, { id: v.id, title: `${p.title} (${v.title})` })
    }
    return map
  }

  /** Our delivery option for the buyer's country, so the order can be fulfilled in Admin like any other. */
  async function shippingOptionFor(country: string): Promise<string | undefined> {
    const { data } = await query.graph({
      entity: "shipping_option",
      fields: ["id", "service_zone.geo_zones.country_code"],
    })
    return (data as any[]).find((o) => (o.service_zone?.geo_zones ?? []).some((g: any) => g.country_code === country))?.id
  }

  async function reserveStock(orderId: string, locationId: string | undefined) {
    if (!locationId) return alert("no_stock_location", orderId, "TikTok Shop channel has no stock location; stock not reserved")
    const { data } = await query.graph({
      entity: "order",
      fields: ["items.id", "items.quantity", "items.variant.inventory_items.inventory_item_id", "items.variant.inventory_items.required_quantity", "items.variant.manage_inventory"],
      filters: { id: orderId },
    })
    const reservations = (data[0] as any).items.flatMap((item: any) =>
      item.variant?.manage_inventory === false
        ? []
        : (item.variant?.inventory_items ?? []).map((ii: any) => ({
            line_item_id: item.id,
            inventory_item_id: ii.inventory_item_id,
            location_id: locationId,
            quantity: Number(item.quantity) * Number(ii.required_quantity ?? 1),
          }))
    )
    if (reservations.length) await createReservationsWorkflow(container).run({ input: { reservations } })
  }

  /** Import / hold / cancel one TikTok order. Safe to call any number of times for the same order. */
  async function processOrder(order: TikTokOrder, skus?: Map<string, VariantRef>): Promise<OrderResult> {
    const [existing] = await service.listTikTokShopOrders({ tiktok_order_id: order.id })
    const imported = existing?.state === "imported"
    const plan = planOrder(order, skus ?? (await variantsBySku()), imported)

    if (plan.action === "wait") {
      if (existing) await service.updateTikTokShopOrders({ id: existing.id, tiktok_status: order.status, tiktok_update_time: order.update_time ?? null })
      return { order: order.id, result: plan.action, reason: plan.reason }
    }

    if (plan.action === "cancel") {
      if (existing.state === "cancelled") return { order: order.id, result: "wait", reason: "Already cancelled" }
      try {
        await cancelOrderWorkflow(container).run({ input: { order_id: existing.medusa_order_id! } })
        await service.updateTikTokShopOrders({ id: existing.id, state: "cancelled", tiktok_status: order.status })
      } catch (e: any) {
        await alert("cancel_failed", order.id, `Cancelled on TikTok but not in Medusa (${e.message}). Cancel order ${existing.medusa_order_id} in Admin.`)
      }
      return { order: order.id, result: "cancel" }
    }

    // Claim the order: the unique tiktok_order_id stops a webhook and the job importing it twice.
    let row = existing
    if (!row) {
      try {
        row = await service.createTikTokShopOrders({ tiktok_order_id: order.id, state: "importing", tiktok_status: order.status, tiktok_update_time: order.update_time ?? null })
      } catch {
        return { order: order.id, result: "wait", reason: "Being imported by another worker" }
      }
    } else if (row.state === "importing" && Date.now() - new Date(row.updated_at).getTime() < 10 * 60 * 1000) {
      return { order: order.id, result: "wait", reason: "Being imported by another worker" }
    }

    if (plan.action === "hold") {
      await service.updateTikTokShopOrders({ id: row.id, state: "held", hold_reason: plan.reason, tiktok_status: order.status })
      await alert("unknown_sku", order.id, `${plan.reason}. Order held: fix the SKU on TikTok or in Medusa; it imports on the next run.`)
      return { order: order.id, result: "hold", reason: plan.reason }
    }

    try {
      const ch = await channelInfo()
      if (ch.disabled) {
        // The channel is switched on by the owner once the connection is tested (owner checklist step 5).
        await service.updateTikTokShopOrders({ id: row.id, state: "failed", hold_reason: "channel disabled" })
        await alert("channel_disabled", config.channel, `TikTok Shop orders are waiting: enable the "${config.channel}" sales channel in Admin.`)
        return { order: order.id, result: "failed", reason: "channel disabled" }
      }
      const [region] = await container.resolve(Modules.REGION).listRegions({ name: REGION_NAME })
      const { result: created } = await createOrderWorkflow(container).run({
        input: {
          region_id: region.id,
          sales_channel_id: ch.id,
          status: "pending",
          email: plan.email,
          currency_code: plan.currency_code,
          shipping_address: plan.address,
          billing_address: plan.address,
          no_notification: true,
          items: plan.items.map((l) => ({
            variant_id: l.variant_id,
            quantity: l.quantity,
            unit_price: l.unit_price,
            title: l.title,
            metadata: { seller_sku: l.seller_sku, tiktok_line_item_ids: l.tiktok_line_item_ids },
          })),
          shipping_methods: [
            { name: "TikTok Shop delivery", amount: plan.shipping_amount, shipping_option_id: await shippingOptionFor(plan.address.country_code), data: {} },
          ],
          // Paid outside Medusa: TikTok collects and pays out. Recorded as a transaction so the order shows as paid.
          transactions: [{ amount: plan.total, currency_code: plan.currency_code, reference: "tiktok_shop", reference_id: order.id }],
          metadata: plan.metadata,
        } as any,
      })
      await reserveStock(created.id, ch.locationId)
      await service.updateTikTokShopOrders({ id: row.id, state: "imported", medusa_order_id: created.id, hold_reason: null, tiktok_status: order.status })
      return { order: order.id, result: "import", medusa_order_id: created.id }
    } catch (e: any) {
      await service.updateTikTokShopOrders({ id: row.id, state: "failed", hold_reason: e.message })
      await alert("import_failed", order.id, `Import failed: ${e.message} (often: not enough stock in Medusa). Retried on the next run.`)
      return { order: order.id, result: "failed", reason: e.message }
    }
  }

  return {
    config,
    client,
    processOrder,

    async processOrderIds(ids: string[]) {
      if (!config.enabled || !ids.length || !(await ready())) return []
      const skus = await variantsBySku()
      const orders = await client.getOrders(ids)
      const out: OrderResult[] = []
      for (const o of orders) out.push(await processOrder(o, skus))
      return out
    },

    /** Catch-up: every order updated since the last run (missed webhooks, held orders after a fix). */
    async importOrders() {
      if (!config.enabled) return { skipped: "TikTok Shop is off" }
      if (!(await ready())) return { skipped: "TikTok Shop not authorised" }
      const nowS = Math.floor(now() / 1000)
      const cursor = (await service.getState<{ t: number }>(ORDERS_CURSOR))?.t ?? nowS - FIRST_RUN_LOOKBACK_S
      const orders = await client.searchOrders(cursor - OVERLAP_S, nowS)
      const skus = await variantsBySku()
      const results: OrderResult[] = []
      for (const o of orders) results.push(await processOrder(o, skus))
      // Held/failed orders aren't "updated" on TikTok after a SKU fix, so retry them too.
      const stuck = (await service.listTikTokShopOrders({ state: ["held", "failed"] })).map((r) => r.tiktok_order_id)
      const retry = stuck.filter((id) => !orders.some((o) => o.id === id))
      if (retry.length) for (const o of await client.getOrders(retry)) results.push(await processOrder(o, skus))
      await service.setState(ORDERS_CURSOR, { t: nowS })
      return { results }
    },

    /** Medusa -> TikTok: available stock in the TikTok channel, only for SKUs whose number changed. */
    async pushStock(force = false) {
      if (!config.pushStock) return { skipped: "Stock push is off" }
      if (!(await ready())) return { skipped: "TikTok Shop not authorised" }
      const ch = await channelInfo()
      const ours = await variantsBySku()
      const availability = await getVariantAvailability(query, { variant_ids: [...ours.values()].map((v) => v.id), sales_channel_id: ch.id })
      const last = (await service.getState<Record<string, number>>(STOCK_PUSHED)) ?? {}
      const byProduct = new Map<string, { id: string; quantity: number }[]>()
      const pushed: Record<string, number> = { ...last }
      for (const p of await client.searchProducts()) {
        for (const s of p.skus ?? []) {
          const v = s.seller_sku ? ours.get(s.seller_sku) : undefined
          if (!v) continue
          const qty = Math.max(0, availability[v.id]?.availability ?? 0)
          if (!force && last[s.seller_sku!] === qty) continue
          byProduct.set(p.id, [...(byProduct.get(p.id) ?? []), { id: s.id, quantity: qty }])
          pushed[s.seller_sku!] = qty
        }
      }
      for (const [productId, skus] of byProduct) await client.updateInventory(productId, skus, process.env.TIKTOK_SHOP_WAREHOUSE_ID || undefined)
      await service.setState(STOCK_PUSHED, pushed)
      return { products: byProduct.size, skus: [...byProduct.values()].flat().length }
    },

    /**
     * Listing sync: match TikTok listings to Medusa by seller SKU, push the store price to any
     * that differ (same price on every channel, content/marketplace/listings.md) and alert for
     * products not yet listed. New listings are created in Seller Center (category, attributes and
     * image upload are per-category there); handover/notes/channels.md §2.
     */
    async syncListings() {
      if (!config.pushListings) return { skipped: "Listing sync is off" }
      if (!(await ready())) return { skipped: "TikTok Shop not authorised" }
      const { products } = await loadChannelProducts(container, config.channel)
      const ourPrice = new Map<string, { amount: number; currency: string; handle: string }>()
      for (const p of products)
        for (const v of p.variants)
          if (v.sku && v.calculated_price?.calculated_amount != null)
            ourPrice.set(v.sku, { amount: v.calculated_price.calculated_amount, currency: (v.calculated_price.currency_code ?? "gbp").toUpperCase(), handle: p.handle })

      const listed = new Set<string>()
      let priceUpdates = 0
      for (const p of await client.searchProducts()) {
        const changes: { id: string; amount: string; currency: string }[] = []
        for (const s of p.skus ?? []) {
          if (!s.seller_sku) continue
          listed.add(s.seller_sku)
          const ours = ourPrice.get(s.seller_sku)
          if (!ours) {
            await alert("listing_unknown_sku", s.seller_sku, `TikTok listing ${p.id} has SKU ${s.seller_sku}, which isn't in Medusa. Orders for it will be held.`)
            continue
          }
          if (Number(s.price?.sale_price) !== ours.amount) changes.push({ id: s.id, amount: ours.amount.toFixed(2), currency: ours.currency })
        }
        if (changes.length) {
          await client.updatePrices(p.id, changes)
          priceUpdates += changes.length
        }
      }
      const unlisted = [...ourPrice.entries()].filter(([sku]) => !listed.has(sku))
      for (const handle of new Set(unlisted.map(([, v]) => v.handle)))
        await alert("not_listed", handle, `${handle} isn't on TikTok Shop yet. Create it in Seller Center with the SKUs from /feeds/report.json.`)
      return { priceUpdates, unlisted: unlisted.map(([sku]) => sku) }
    },

    /** Medusa shipment -> TikTok: tracking number for a self-shipped TikTok order. */
    async pushTracking(fulfillmentId: string) {
      if (!config.enabled) return { skipped: "TikTok Shop is off" }
      if (!(await ready())) return { skipped: "TikTok Shop not authorised" }
      const { data } = await query.graph({
        entity: "fulfillment",
        fields: ["id", "labels.tracking_number", "order.id", "order.metadata"],
        filters: { id: fulfillmentId },
      })
      const f = data[0] as any
      const externalId = f?.order?.metadata?.source === "tiktok_shop" ? (f.order.metadata.external_order_id as string) : null
      if (!externalId) return { skipped: "Not a TikTok Shop order" }
      const tracking = f.labels?.find((l: any) => l.tracking_number)?.tracking_number
      const [row] = await service.listTikTokShopOrders({ tiktok_order_id: externalId })
      if (row?.tracking_pushed_at) return { skipped: "Tracking already sent" }
      if (!tracking || !config.shippingProviderId) {
        await alert("tracking_missing", externalId, !tracking ? "Shipment has no tracking number; add it in TikTok Seller Center." : "TIKTOK_SHOP_SHIPPING_PROVIDER_ID not set; tracking not sent.")
        return { skipped: "No tracking number or provider" }
      }
      try {
        await client.markShipped(externalId, tracking, config.shippingProviderId)
        if (row) await service.updateTikTokShopOrders({ id: row.id, tracking_pushed_at: new Date() })
        return { sent: tracking }
      } catch (e: any) {
        await alert("tracking_failed", externalId, `Tracking ${tracking} not accepted: ${e.message}. Enter it in Seller Center.`)
        return { failed: e.message }
      }
    },

    /**
     * TikTok -> Medusa: returns and refunds. Each one is recorded on the order (metadata.tiktok_returns)
     * and the link row; a return that sends goods back raises an alert so the owner receives it in
     * Admin (which restocks). Refund money moves inside TikTok, never through our payment providers.
     */
    async mirrorReturns() {
      if (!config.enabled) return { skipped: "TikTok Shop is off" }
      if (!(await ready())) return { skipped: "TikTok Shop not authorised" }
      const nowS = Math.floor(now() / 1000)
      const cursor = (await service.getState<{ t: number }>(RETURNS_CURSOR))?.t ?? nowS - FIRST_RUN_LOOKBACK_S
      const returns = await client.searchReturns(cursor - OVERLAP_S, nowS)
      const orderModule = container.resolve(Modules.ORDER)
      let mirrored = 0
      for (const r of returns) {
        const [row] = await service.listTikTokShopOrders({ tiktok_order_id: r.order_id })
        if (!row?.medusa_order_id) continue
        const entry = { return_id: r.return_id, type: r.return_type, status: r.return_status, refund: r.refund_amount?.refund_total, currency: r.refund_amount?.currency, skus: (r.return_line_items ?? []).map((l) => l.seller_sku), update_time: r.update_time }
        const refunds = { ...((row.refunds as Record<string, unknown>) ?? {}), [r.return_id]: entry }
        await service.updateTikTokShopOrders({ id: row.id, refunds })
        const order = await orderModule.retrieveOrder(row.medusa_order_id)
        await orderModule.updateOrders(row.medusa_order_id, { metadata: { ...(order.metadata ?? {}), tiktok_returns: Object.values(refunds) } })
        if (r.return_type && r.return_type !== "REFUND")
          await alert("return_incoming", r.return_id, `TikTok return for order ${r.order_id} (${entry.skus.join(", ")}), status ${r.return_status}. When it arrives, receive it on order ${row.medusa_order_id} in Admin to restock.`)
        mirrored++
      }
      await service.setState(RETURNS_CURSOR, { t: nowS })
      return { mirrored }
    },
  }
}
