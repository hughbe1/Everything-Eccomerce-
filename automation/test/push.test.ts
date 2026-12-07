import { test } from "node:test"
import assert from "node:assert/strict"
import { MedusaAdmin, SafetyError } from "../src/lib/medusa.ts"
import { analyse } from "../src/products/pipeline.ts"
import { pushApproved } from "../src/products/push.ts"
import { cand, cfg, fakeMedusa, seedBook, stores } from "./helpers.ts"

const noCopy = () => ({ file: null, description: null, bullets: [], listing_title: null, placeholders: [] })
const run = (rows: ReturnType<typeof cand>[]) => analyse(rows, stores, cfg, { sleep: seedBook() }, { loadCopy: noCopy })

test("client refuses anything but creating draft products", async () => {
  const { fetch, calls } = fakeMedusa()
  const m = new MedusaAdmin({ url: "http://medusa.test", apiKey: "sk_test", fetch })
  await assert.rejects(() => m.createDraftProduct({ status: "published" } as any), SafetyError)
  await assert.rejects(() => (m as any).request("POST", "/admin/products/prod_1", { status: "draft" }), SafetyError)
  await assert.rejects(() => (m as any).request("POST", "/admin/products/prod_1/variants/v1", { prices: [] }), SafetyError)
  await assert.rejects(() => (m as any).request("DELETE", "/admin/products/prod_1"), SafetyError)
  await assert.rejects(() => (m as any).request("POST", "/admin/price-lists", { status: "draft" }), SafetyError)
  assert.equal(calls.length, 0, "nothing left the process")
})

test("secret API key goes as HTTP Basic auth", async () => {
  let auth = ""
  const m = new MedusaAdmin({
    url: "http://medusa.test",
    apiKey: "sk_abc",
    fetch: async (_u, init) => ((auth = init!.headers!.authorization), { ok: true, status: 200, json: async () => ({ sales_channels: [] }), text: async () => "" }),
  })
  await m.salesChannelId("sleep")
  assert.equal(auth, `Basic ${Buffer.from("sk_abc:").toString("base64")}`)
})

test("only approved rows are pushed; dry run sends no writes", async () => {
  const rows = [cand({ id: "curl", handle: "curl", sku_code: "CURL", approved: "true" }), cand({ id: "other", handle: "other", sku_code: "OTH" })]
  const { fetch, calls } = fakeMedusa()
  const out = await pushApproved(run(rows), new MedusaAdmin({ url: "http://m", apiKey: "sk_x", fetch }), { apply: false })
  assert.equal(out.length, 1)
  assert.equal(out[0].action, "would-create")
  assert.ok(calls.every((c) => c.method === "GET"))
})

test("apply creates a draft in the store's channel with feed-ready fields", async () => {
  const rows = [cand({ id: "curl", title: "Silk Heatless Curler Set", handle: "silk-heatless-curler-set", sku_code: "CURL", material: "100% mulberry silk", images: "https://img/1.jpg|https://img/2.jpg", gtin: "SLP-CURL-CHAM=5012345678900", approved: "true" })]
  const { fetch, calls } = fakeMedusa()
  const out = await pushApproved(run(rows), new MedusaAdmin({ url: "http://m", apiKey: "sk_x", fetch }), { apply: true })
  assert.equal(out[0].action, "created")
  const post = calls.find((c) => c.method === "POST")!
  const b = post.body
  assert.equal(b.status, "draft")
  assert.deepEqual(b.sales_channels, [{ id: "sc_sleep" }])
  assert.equal(b.shipping_profile_id, "sp_1")
  assert.deepEqual(b.tags, [{ id: "tag_rest" }])
  assert.deepEqual(b.options, [{ title: "Colour", values: ["Champagne", "Midnight"] }])
  assert.deepEqual(b.variants.map((v: any) => v.sku), ["SLP-CURL-CHAM", "SLP-CURL-MIDN"])
  assert.equal(b.variants[0].ean, "5012345678900")
  assert.equal(b.variants[1].ean, undefined)
  assert.deepEqual(b.variants[0].prices, [{ amount: 25, currency_code: "gbp" }])
  assert.deepEqual(b.images, [{ url: "https://img/1.jpg" }, { url: "https://img/2.jpg" }])
  assert.equal(b.thumbnail, "https://img/1.jpg")
  assert.equal(b.material, "100% mulberry silk")
  assert.equal(b.metadata.condition, "new")
  assert.equal(b.metadata.brand, process.env.BRAND_NAME || "Evenfall")
  assert.equal(b.metadata.pillar, "rest")
  assert.equal(b.metadata.source, "automation/product-pipeline")
})

test("idempotent by SKU: a second run changes nothing; partial matches are refused", async () => {
  const rows = [cand({ id: "curl", handle: "curl", sku_code: "CURL", approved: "true" })]
  const fake = fakeMedusa()
  const m = new MedusaAdmin({ url: "http://m", apiKey: "sk_x", fetch: fake.fetch })
  await pushApproved(run(rows), m, { apply: true })
  const again = await pushApproved(run(rows), m, { apply: true })
  assert.equal(again[0].action, "skipped")
  assert.equal(fake.calls.filter((c) => c.method === "POST").length, 1)

  const partial = fakeMedusa({ "SLP-CURL-CHAM": { product_id: "prod_live", status: "published", inventory_item_id: "inv_1" } })
  const res = await pushApproved(run(rows), new MedusaAdmin({ url: "http://m", apiKey: "sk_x", fetch: partial.fetch }), { apply: true })
  assert.equal(res[0].action, "error")
  assert.equal(partial.calls.filter((c) => c.method === "POST").length, 0)
})

test("bundles become inventory kits of their parts (parts pushed first)", async () => {
  const rows = [
    cand({ id: "hair", type: "bundle", handle: "hair-set", sku_code: "HAIR", price_gbp: "49", components: "curl*1;scrn*2", approved: "true", fob_usd_low: "0.8", fob_usd_high: "1.5" }),
    cand({ id: "curl", handle: "curl", sku_code: "CURL", approved: "true" }),
    cand({ id: "scrn", handle: "silk-scrunchies", sku_code: "SCRN", price_gbp: "15" }),
  ]
  const fake = fakeMedusa({
    "SLP-SCRN-CHAM": { product_id: "p_s", status: "published", inventory_item_id: "inv_s_c" },
    "SLP-SCRN-MIDN": { product_id: "p_s", status: "published", inventory_item_id: "inv_s_m" },
  })
  const out = await pushApproved(run(rows), new MedusaAdmin({ url: "http://m", apiKey: "sk_x", fetch: fake.fetch }), { apply: true })
  assert.deepEqual(out.map((o) => [o.id, o.action]), [["curl", "created"], ["hair", "created"]])
  const bundlePost = fake.calls.filter((c) => c.method === "POST")[1].body
  assert.equal(bundlePost.status, "draft")
  assert.deepEqual(bundlePost.variants[0].inventory_items, [
    { inventory_item_id: "inv_SLP-CURL-CHAM", required_quantity: 1 },
    { inventory_item_id: "inv_s_c", required_quantity: 2 },
  ])
  assert.equal(bundlePost.metadata.bundle.singles_total_gbp, 55)
  assert.equal(bundlePost.metadata.bundle.savings_claim_allowed, false, "curler has never been on sale")
})

test("blocked products are never pushed, even if approved", async () => {
  const fake = fakeMedusa()
  const out = await pushApproved(run([cand({ id: "spray", handle: "spray", sku_code: "SPRY", flags: "cosmetic", approved: "true" })]), new MedusaAdmin({ url: "http://m", apiKey: "sk_x", fetch: fake.fetch }), { apply: true })
  assert.equal(out[0].action, "skipped")
  assert.equal(fake.calls.length, 0)
})
