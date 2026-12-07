/**
 * Pushes owner-approved rows to Medusa as DRAFT products (never published), idempotent by SKU.
 * Dry run by default: prints and saves the plan. `--apply` sends it.
 * Existing products are never touched: if any planned SKU already exists, the row is skipped.
 */
import type { StoreConfig } from "../lib/config.ts"
import { brandFor } from "../lib/config.ts"
import type { MedusaAdmin } from "../lib/medusa.ts"
import type { Analysis } from "./pipeline.ts"

export type PushOutcome = {
  id: string
  title: string
  action: "would-create" | "created" | "skipped" | "error"
  reason: string
  skus: string[]
  product_id?: string
  payload?: Record<string, unknown>
}

export const AUTOMATION_SOURCE = "automation/product-pipeline"

export function buildPayload(
  a: Analysis,
  ctx: { salesChannelId: string | null; shippingProfileId: string | null; tagId: string | null; kitItems?: Map<string, { inventory_item_id: string; required_quantity: number }[]> },
): { status: "draft" } & Record<string, unknown> {
  const c = a.candidate
  const store: StoreConfig = a.store
  const options = c.options.length ? c.options : [{ title: "Default", values: ["Default"] }]
  const variants = a.variants.map((v, i) => {
    const kit = ctx.kitItems?.get(v.sku)
    return {
      title: v.title,
      sku: v.sku,
      ...(v.gtin ? { ean: v.gtin } : {}),
      manage_inventory: true,
      allow_backorder: false,
      variant_rank: i,
      options: c.options.length ? v.options : { Default: "Default" },
      prices: [{ amount: c.price_gbp, currency_code: store.currency }],
      ...(c.weight_g != null ? { weight: c.weight_g } : {}),
      ...(c.material ? { material: c.material } : {}),
      ...(kit ? { inventory_items: kit } : {}),
      metadata: { gtin_status: v.gtin ? "set" : "pending (GS1 UK barcode or brand + SKU)" },
    }
  })
  const description = a.copy.description ?? (c.description || null)
  return {
    status: "draft",
    title: c.title,
    handle: c.handle,
    ...(c.subtitle ? { subtitle: c.subtitle } : {}),
    ...(description ? { description } : {}),
    ...(c.material ? { material: c.material } : {}),
    ...(c.weight_g != null ? { weight: c.weight_g } : {}),
    discountable: true,
    options: options.map((o) => ({ title: o.title, values: o.values })),
    variants,
    ...(ctx.salesChannelId ? { sales_channels: [{ id: ctx.salesChannelId }] } : {}),
    ...(ctx.shippingProfileId ? { shipping_profile_id: ctx.shippingProfileId } : {}),
    ...(ctx.tagId ? { tags: [{ id: ctx.tagId }] } : {}),
    ...(c.images.length ? { images: c.images.map((url) => ({ url })), thumbnail: c.images[0] } : {}),
    metadata: {
      source: AUTOMATION_SOURCE,
      candidate_id: c.id,
      store: store.id,
      pillar: store.pillar,
      brand: brandFor(store),
      condition: "new",
      product_type: c.type,
      listing_title: a.copy.listing_title,
      copy_file: a.copy.file,
      score: a.score.total,
      verdict: a.score.verdict,
      judged_scores_confirmed: c.judged_confirmed,
      evidence_source: c.source,
      ...(a.savings
        ? {
            bundle: {
              components: c.components,
              singles_total_gbp: a.savings.singles_total,
              savings_claim_allowed: a.savings.claim_allowed,
              savings_wording: a.savings.wording,
            },
          }
        : {}),
    },
  }
}

export async function pushApproved(
  results: Analysis[],
  medusa: MedusaAdmin | null,
  opts: { apply: boolean; log?: (s: string) => void },
): Promise<PushOutcome[]> {
  const log = opts.log ?? (() => {})
  const approved = results.filter((a) => a.candidate.approved)
  // singles first, so bundle kits can find their parts
  approved.sort((a, b) => (a.candidate.type === b.candidate.type ? 0 : a.candidate.type === "single" ? -1 : 1))
  const out: PushOutcome[] = []
  const cache = new Map<string, string | null>()
  const memo = async (key: string, fn: () => Promise<string | null>) => {
    if (!cache.has(key)) cache.set(key, await fn())
    return cache.get(key)!
  }
  const resultsById = new Map(results.map((r) => [r.candidate.id, r]))

  for (const a of approved) {
    const c = a.candidate
    const skus = a.variants.map((v) => v.sku)
    const base = { id: c.id, title: c.title, skus }
    if (a.score.verdict === "blocked") {
      out.push({ ...base, action: "skipped", reason: `compliance block: ${a.score.blocks.join("; ")}` })
      continue
    }
    if (a.kit_errors.length) {
      out.push({ ...base, action: "error", reason: a.kit_errors.join("; ") })
      continue
    }
    if (!medusa) {
      out.push({ ...base, action: "would-create", reason: "offline plan (no Medusa connection): SKU and handle checks run on --apply", payload: buildPayload(a, { salesChannelId: null, shippingProfileId: null, tagId: null }) })
      continue
    }
    try {
      const existing = await medusa.variantsBySku(skus)
      if (existing.size === skus.length) {
        const st = [...new Set([...existing.values()].map((v) => v.status))].join("/")
        out.push({ ...base, action: "skipped", reason: `already in Medusa (status ${st}); not changed`, product_id: [...existing.values()][0].product_id })
        continue
      }
      if (existing.size > 0) {
        out.push({ ...base, action: "error", reason: `some SKUs already exist (${[...existing.keys()].join(", ")}): fix by hand in Admin, automation never edits existing products` })
        continue
      }
      const sameHandle = await medusa.productByHandle(c.handle)
      if (sameHandle) {
        out.push({ ...base, action: "error", reason: `handle "${c.handle}" is used by another product (${sameHandle.status}) with different SKUs` })
        continue
      }
      const salesChannelId = await memo(`sc:${a.store.sales_channel}`, () => medusa.salesChannelId(a.store.sales_channel))
      if (!salesChannelId) {
        out.push({ ...base, action: "error", reason: `sales channel "${a.store.sales_channel}" not found in Medusa` })
        continue
      }
      const shippingProfileId = await memo("sp", () => medusa.defaultShippingProfileId())
      const tagId = await memo(`tag:${a.store.pillar}`, () => medusa.tagId(`pillar:${a.store.pillar}`))
      let kitItems: Map<string, { inventory_item_id: string; required_quantity: number }[]> | undefined
      if (c.type === "bundle") {
        const partSkus = [...new Set(a.kits.flatMap((k) => k.items.map((i) => i.sku)))]
        const parts = await medusa.variantsBySku(partSkus)
        const missing = partSkus.filter((s) => !parts.get(s)?.inventory_item_id)
        if (missing.length) {
          const inRun = c.components.filter((x) => resultsById.get(x.ref)?.candidate.approved).map((x) => x.ref)
          const msg = `parts not in Medusa yet: ${missing.join(", ")}. Approve and push the parts first${inRun.length ? "" : " (set approved=true on them)"}`
          out.push({ ...base, action: opts.apply ? "error" : "would-create", reason: opts.apply ? msg : `${msg}; on --apply the parts in this run are created first` })
          continue
        }
        kitItems = new Map(a.kits.map((k) => [k.bundle_sku, k.items.map((i) => ({ inventory_item_id: parts.get(i.sku)!.inventory_item_id!, required_quantity: i.qty }))]))
      }
      const payload = buildPayload(a, { salesChannelId, shippingProfileId, tagId, kitItems })
      if (!opts.apply) {
        out.push({ ...base, action: "would-create", reason: "dry run: SKUs and handle are free", payload })
        continue
      }
      const res = await medusa.createDraftProduct(payload)
      log(`created draft ${c.title} (${res.product?.id})`)
      out.push({ ...base, action: "created", reason: "created as draft, not published", product_id: res.product?.id })
    } catch (err) {
      out.push({ ...base, action: "error", reason: (err as Error).message })
    }
  }
  return out
}
