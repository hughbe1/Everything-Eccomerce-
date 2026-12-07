import { readFileSync } from "node:fs"
import { fromAutomation } from "./paths.ts"
import { envFlag } from "./env.ts"

export type SeasonalAngle = { angle: string; from: string; to: string; why: string }
export type StoreConfig = {
  id: string
  name: string
  sales_channel: string
  marketplace_channels: string[]
  pillar: string
  sku_prefix: string
  currency: string
  brand_default: string
  dice_roll: boolean
  catalogue_file: string | null
  copy_dir: string | null
  listings_file: string | null
  angles_file: string | null
  content: {
    evergreen: string[]
    seasonal: SeasonalAngle[]
    fallback: string[]
    angles_per_week: number
    hooks_per_angle: number
    location: string
    channels: ("tiktok" | "reels" | "tiktok-shop")[]
    angle_products: Record<string, string | null>
  }
}

export type EconomicsConfig = {
  fx_gbp_per_usd: number
  duty_rate: number
  import_vat_rate: number
  sales_vat_rate: number
  default_freight_gbp: number
  default_ship_gbp: number
  payment_pct: number
  payment_fixed_gbp: number
  returns_pct: number
  dice_probability: number
  tiktok_commission_pct: number
  tiktok_creator_pct: number
  tiktok_ship_fee_gbp: number
  typical_first_purchase_roas: [number, number]
  min_contribution_after_dice_gbp: number
  vat_registered: boolean
}

const readJson = (p: string) => JSON.parse(readFileSync(fromAutomation(p), "utf8"))

export function loadStores(): Record<string, StoreConfig> {
  const raw = readJson("config/stores.json") as Record<string, unknown>
  const out: Record<string, StoreConfig> = {}
  for (const [id, v] of Object.entries(raw)) if (!id.startsWith("_")) out[id] = { id, ...(v as Omit<StoreConfig, "id">) }
  return out
}

export function getStore(id: string, stores = loadStores()): StoreConfig {
  const s = stores[id]
  if (!s) throw new Error(`Unknown store "${id}". Add it to automation/config/stores.json (copy the "sleep" entry).`)
  return s
}

export function loadEconomics(): EconomicsConfig {
  const raw = readJson("config/economics.json")
  return { ...raw, vat_registered: envFlag("VAT_REGISTERED") }
}

export function brandFor(store: StoreConfig): string {
  return process.env.BRAND_NAME?.trim() || store.brand_default
}
