/**
 * Server-side Purchase events for Meta (Conversions API) and TikTok (Events API).
 * Pure builders: no I/O, so they are unit tested.
 *
 * Contract with the storefront (A3), read from order.metadata (copied from cart.metadata at checkout):
 *   ad_consent: true      the shopper accepted advertising cookies (privacy notice: nothing sent without it)
 *   event_id: string      the same id the browser pixel used for this Purchase, so the platform de-duplicates
 *   ad_context?: { fbp, fbc, ttclid, ttp, client_ip_address, client_user_agent, event_source_url }
 *
 * De-duplication: Meta and TikTok drop a server event whose event name + event_id match a browser event
 * received within 48 hours (developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events;
 * TikTok: ads.tiktok.com help "event deduplication", via Tealium/Adobe guides; checked 2026-12-06).
 * Hashing: SHA-256 of normalised values, as both platforms require.
 */
import { createHash } from "crypto"

export type AdContext = {
  fbp?: string
  fbc?: string
  ttclid?: string
  ttp?: string
  client_ip_address?: string
  client_user_agent?: string
  event_source_url?: string
}

export type PurchaseOrder = {
  id: string
  email?: string | null
  customer_id?: string | null
  currency_code: string
  total: number | string
  created_at?: string | Date
  metadata?: Record<string, any> | null
  sales_channel?: { name?: string } | null
  shipping_address?: { first_name?: string | null; last_name?: string | null; phone?: string | null; city?: string | null; postal_code?: string | null; country_code?: string | null } | null
  items?: { variant_sku?: string | null; title?: string | null; quantity: number | string; unit_price: number | string }[] | null
}

export type Eligibility = { send: true; eventId: string; context: AdContext } | { send: false; reason: string }

/** Only own-store orders, only with ad consent, only with the browser's event_id. */
export function eligibility(order: PurchaseOrder, ownChannel: string): Eligibility {
  if (order.sales_channel?.name !== ownChannel) return { send: false, reason: `not the ${ownChannel} store` }
  const m = order.metadata ?? {}
  if (m.ad_consent !== true) return { send: false, reason: "no ad consent" }
  const eventId = typeof m.event_id === "string" ? m.event_id.trim() : ""
  // Without the browser's id the platforms can't de-duplicate, and a Purchase would count twice.
  if (!eventId) return { send: false, reason: "no event_id from the storefront" }
  return { send: true, eventId, context: (m.ad_context ?? {}) as AdContext }
}

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex")
const norm = (v?: string | null) => (v ?? "").trim().toLowerCase()

/** UK numbers to international digits: "07700 900123" -> "447700900123". */
export function phoneDigits(phone?: string | null, country = "gb"): string {
  let d = (phone ?? "").replace(/[^\d+]/g, "")
  if (d.startsWith("+")) return d.slice(1)
  if (d.startsWith("00")) return d.slice(2)
  if (country === "gb" && d.startsWith("0")) return `44${d.slice(1)}`
  return d
}

function hashed(v: string): string[] | undefined {
  return v ? [sha256(v)] : undefined
}

function contents(order: PurchaseOrder) {
  return (order.items ?? []).map((i) => ({ id: i.variant_sku ?? "", title: i.title ?? "", quantity: Number(i.quantity), price: Number(i.unit_price) }))
}

const eventTime = (order: PurchaseOrder, now: Date) => Math.floor(new Date(order.created_at ?? now).getTime() / 1000)

export function metaPurchase(order: PurchaseOrder, eventId: string, ctx: AdContext, opts: { testEventCode?: string | null; now?: Date } = {}) {
  const a = order.shipping_address ?? {}
  const country = norm(a.country_code)
  const items = contents(order)
  const user_data = Object.fromEntries(
    Object.entries({
      em: hashed(norm(order.email)),
      ph: hashed(phoneDigits(a.phone, country)),
      fn: hashed(norm(a.first_name)),
      ln: hashed(norm(a.last_name)),
      ct: hashed(norm(a.city).replace(/[^a-z]/g, "")),
      zp: hashed(norm(a.postal_code).replace(/\s/g, "")),
      country: hashed(country),
      external_id: hashed(order.customer_id ?? ""),
      fbp: ctx.fbp,
      fbc: ctx.fbc,
      client_ip_address: ctx.client_ip_address,
      client_user_agent: ctx.client_user_agent,
    }).filter(([, v]) => v !== undefined && v !== "")
  )
  return {
    data: [
      {
        event_name: "Purchase",
        event_time: eventTime(order, opts.now ?? new Date()),
        event_id: eventId,
        action_source: "website",
        ...(ctx.event_source_url ? { event_source_url: ctx.event_source_url } : {}),
        user_data,
        custom_data: {
          currency: order.currency_code.toUpperCase(),
          value: Number(order.total),
          order_id: order.id,
          content_type: "product",
          content_ids: items.map((i) => i.id),
          contents: items.map((i) => ({ id: i.id, quantity: i.quantity, item_price: i.price })),
          num_items: items.reduce((n, i) => n + i.quantity, 0),
        },
      },
    ],
    ...(opts.testEventCode ? { test_event_code: opts.testEventCode } : {}),
  }
}

export function tiktokPurchase(order: PurchaseOrder, eventId: string, ctx: AdContext, opts: { pixelCode: string; eventName: string; testEventCode?: string | null; now?: Date }) {
  const a = order.shipping_address ?? {}
  const phone = phoneDigits(a.phone, norm(a.country_code))
  const items = contents(order)
  const user = Object.fromEntries(
    Object.entries({
      email: order.email ? sha256(norm(order.email)) : undefined,
      phone: phone ? sha256(`+${phone}`) : undefined,
      external_id: order.customer_id ? sha256(order.customer_id) : undefined,
      ttclid: ctx.ttclid,
      ttp: ctx.ttp,
      ip: ctx.client_ip_address,
      user_agent: ctx.client_user_agent,
    }).filter(([, v]) => v !== undefined && v !== "")
  )
  return {
    event_source: "web",
    event_source_id: opts.pixelCode,
    ...(opts.testEventCode ? { test_event_code: opts.testEventCode } : {}),
    data: [
      {
        event: opts.eventName,
        event_time: eventTime(order, opts.now ?? new Date()),
        event_id: eventId,
        user,
        properties: {
          currency: order.currency_code.toUpperCase(),
          value: Number(order.total),
          order_id: order.id,
          content_type: "product",
          contents: items.map((i) => ({ content_id: i.id, content_name: i.title, quantity: i.quantity, price: i.price })),
        },
        ...(ctx.event_source_url ? { page: { url: ctx.event_source_url } } : {}),
      },
    ],
  }
}
