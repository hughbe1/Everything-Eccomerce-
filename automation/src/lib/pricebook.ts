/**
 * What is actually on sale, per store: product prices, delivery fee, free-delivery threshold, offers.
 * Offline source: the backend's seed catalogue (store/backend/data/<store>-products.json, read-only).
 * Live source: Medusa Admin API (product prices), which overrides the seed prices.
 * Used by bundle savings (only real prices count) and by the content linter (prices in content must match).
 */
import { existsSync, readFileSync } from "node:fs"
import { fromRepo } from "./paths.ts"
import type { StoreConfig } from "./config.ts"

export type PriceBook = {
  store: string
  source: "seed-catalogue" | "medusa-live" | "none"
  /** handle → price in GBP (live/catalogue only) */
  products: Map<string, { title: string; price: number; status?: string }>
  delivery_fee: number | null
  free_delivery_threshold: number | null
  /** offer prices, e.g. the £29 add-on */
  offers: { code: string; price: number; description: string }[]
  /** allowed bundle reference figures: singles totals and savings that passed bundleSavings() */
  bundle_refs: Map<string, { singles_total: number; saving: number }>
  dice_roll: boolean
}

export function emptyPriceBook(store: StoreConfig): PriceBook {
  return {
    store: store.id,
    source: "none",
    products: new Map(),
    delivery_fee: null,
    free_delivery_threshold: null,
    offers: [],
    bundle_refs: new Map(),
    dice_roll: store.dice_roll,
  }
}

export function loadSeedPriceBook(store: StoreConfig): PriceBook {
  const book = emptyPriceBook(store)
  if (!store.catalogue_file) return book
  const file = fromRepo(store.catalogue_file)
  if (!existsSync(file)) return book
  const data = JSON.parse(readFileSync(file, "utf8"))
  book.source = "seed-catalogue"
  for (const p of data.products ?? []) book.products.set(p.handle, { title: p.title, price: Number(p.price_gbp) })
  const zones = data.delivery?.zones ?? []
  const gb = zones.find((z: { code: string }) => z.code === "gb") ?? zones[0]
  book.delivery_fee = gb ? Number(gb.price_gbp) : null
  book.free_delivery_threshold = data.delivery?.free_delivery_threshold_gbp ?? null
  for (const o of data.offers ?? [])
    if (o.active !== false) book.offers.push({ code: o.code, price: Number(o.price_gbp), description: o._readme ?? o.type })
  book.dice_roll = store.dice_roll && data.channel?.dice_roll?.enabled !== false
  return book
}

/** Every £ figure that may appear in content for this store. */
export function allowedAmounts(book: PriceBook): Set<number> {
  const s = new Set<number>()
  for (const p of book.products.values()) s.add(p.price)
  if (book.delivery_fee != null) s.add(book.delivery_fee)
  if (book.free_delivery_threshold != null) s.add(book.free_delivery_threshold)
  for (const o of book.offers) s.add(o.price)
  return s
}
