/**
 * Reads the catalogue for one sales channel the way the store shows it:
 * UK region prices (VAT-inclusive, as on the shelf) and stock available to that channel.
 * Used by the feeds and by the TikTok Shop listing/stock sync.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, getVariantAvailability, Modules, QueryContext } from "@medusajs/framework/utils"
import { REGION_NAME } from "../../../lib/settings"
import { FeedProduct, feedableProducts } from "./feeds"

export const PRODUCT_FIELDS = [
  "id",
  "handle",
  "title",
  "description",
  "material",
  "thumbnail",
  "status",
  "metadata",
  "*images",
  "*options",
  "sales_channels.id",
  "sales_channels.name",
  "variants.id",
  "variants.sku",
  "variants.ean",
  "variants.barcode",
  "variants.weight",
  "*variants.options",
  "variants.calculated_price.*",
]

type LoadedVariant = FeedProduct["variants"][number] & { id: string; weight?: number | null }
export type LoadedProduct = Omit<FeedProduct, "variants"> & { id: string; variants: LoadedVariant[] }

export async function loadChannelProducts(container: MedusaContainer, channelName: string) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const [channel] = await container.resolve(Modules.SALES_CHANNEL).listSalesChannels({ name: channelName })
  if (!channel) throw new Error(`Sales channel "${channelName}" not found`)
  const [region] = await container.resolve(Modules.REGION).listRegions({ name: REGION_NAME })
  if (!region) throw new Error(`Region "${REGION_NAME}" not found`)

  const { data } = await query.graph({
    entity: "product",
    fields: PRODUCT_FIELDS,
    filters: { status: "published" },
    context: {
      variants: { calculated_price: QueryContext({ region_id: region.id, currency_code: region.currency_code }) },
    },
  })
  const products = feedableProducts(data as unknown as FeedProduct[], channelName) as unknown as LoadedProduct[]

  const variantIds = products.flatMap((p) => p.variants.map((v) => v.id))
  const availability = variantIds.length
    ? await getVariantAvailability(query, { variant_ids: variantIds, sales_channel_id: channel.id })
    : {}
  for (const p of products)
    for (const v of p.variants) v.inventory_quantity = availability[v.id]?.availability ?? null

  return { channel, region, products }
}
