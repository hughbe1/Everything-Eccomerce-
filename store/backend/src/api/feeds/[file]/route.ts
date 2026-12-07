/**
 * Product feeds (D-028). Off unless FEEDS_ENABLED=true.
 *   GET /feeds/meta.csv      Meta Commerce Manager scheduled feed
 *   GET /feeds/google.xml    Google Merchant Center scheduled fetch
 *   GET /feeds/report.json   what each product is still missing
 * If FEED_TOKEN is set, every feed needs ?token=<FEED_TOKEN> (or header x-feed-token).
 */
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { timingSafeEqual } from "crypto"
import { BRAND_NAME } from "../../../lib/settings"
import { feedConfig } from "../../../modules/channels/lib/flags"
import { buildItems, googleXml, metaCsv, splitListable, validationReport } from "../../../modules/channels/lib/feeds"
import { loadChannelProducts } from "../../../modules/channels/lib/load-products"

export const AUTHENTICATE = false

function tokenOk(expected: string | null, given: unknown): boolean {
  if (!expected) return true
  if (typeof given !== "string") return false
  const a = Buffer.from(expected)
  const b = Buffer.from(given)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const config = feedConfig()
  const file = req.params.file
  if (!config.enabled || !["meta.csv", "google.xml", "report.json"].includes(file)) {
    return res.status(404).json({ message: "Not found" })
  }
  if (!tokenOk(config.token, req.query.token ?? req.headers["x-feed-token"])) {
    return res.status(401).json({ message: "Feed token required" })
  }

  const { products } = await loadChannelProducts(req.scope, config.channel)
  const items = buildItems(products, config.storefrontUrl, BRAND_NAME)
  res.setHeader("Cache-Control", "no-store")

  if (file === "report.json") return res.json(validationReport(items, config.channel))

  const { listable } = splitListable(items)
  if (file === "meta.csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8")
    return res.send(metaCsv(listable))
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8")
  return res.send(googleXml(listable, { title: BRAND_NAME, link: config.storefrontUrl }))
}
