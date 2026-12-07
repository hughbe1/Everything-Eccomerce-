import { loadEconomics, loadStores } from "../src/lib/config.ts"
import { loadSeedPriceBook } from "../src/lib/pricebook.ts"
import { rowToCandidate, type Candidate } from "../src/products/sheet.ts"
import type { FetchLike } from "../src/lib/medusa.ts"

export const stores = loadStores()
export const sleep = stores.sleep
export const cfg = { ...loadEconomics(), vat_registered: false }
export const seedBook = () => loadSeedPriceBook(sleep)

export function cand(over: Record<string, string>, row = 2): Candidate {
  return rowToCandidate(
    {
      id: "x",
      store: "sleep",
      type: "single",
      title: "X",
      handle: "x",
      price_gbp: "25",
      fob_usd_low: "1.20",
      fob_usd_high: "6.00",
      freight_gbp: "0.30",
      ship_gbp: "2.00",
      weight_g: "80",
      sizes: "1",
      sku_code: "XX",
      options: "Colour=Champagne|Midnight",
      problem: "12",
      demo: "15",
      demand: "14",
      competition: "6",
      repeat: "4",
      flags: "claims-temptation",
      ...over,
    },
    row,
  )
}

export type Call = { method: string; url: string; body?: any }

/** A fake Medusa Admin API. `variants` = existing SKUs. Records every call; never touches the network. */
export function fakeMedusa(variants: Record<string, { product_id: string; status: string; inventory_item_id: string }> = {}) {
  const calls: Call[] = []
  const fetch: FetchLike = async (url, init) => {
    const method = init?.method ?? "GET"
    const body = init?.body ? JSON.parse(init.body) : undefined
    calls.push({ method, url, body })
    const u = new URL(url)
    const json = (j: unknown) => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) })
    if (u.pathname === "/admin/sales-channels") return json({ sales_channels: [{ id: "sc_sleep", name: "sleep" }] })
    if (u.pathname === "/admin/shipping-profiles") return json({ shipping_profiles: [{ id: "sp_1", type: "default" }] })
    if (u.pathname === "/admin/product-tags") return json({ product_tags: [{ id: "tag_rest", value: "pillar:rest" }] })
    if (u.pathname === "/admin/product-variants") {
      const skus = u.searchParams.getAll("sku[]")
      return json({
        variants: skus.filter((s) => variants[s]).map((s) => ({ id: `var_${s}`, sku: s, product_id: variants[s].product_id, product: { status: variants[s].status }, inventory_items: [{ inventory_item_id: variants[s].inventory_item_id }] })),
      })
    }
    if (u.pathname === "/admin/products" && method === "GET") return json({ products: [], count: 0 })
    if (u.pathname === "/admin/products" && method === "POST") {
      for (const v of body.variants) variants[v.sku] = { product_id: `prod_${body.handle}`, status: body.status, inventory_item_id: `inv_${v.sku}` }
      return json({ product: { id: `prod_${body.handle}`, status: body.status } })
    }
    return { ok: false, status: 404, json: async () => ({}), text: async () => "not found" }
  }
  return { fetch, calls, variants }
}
