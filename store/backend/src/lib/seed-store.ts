/**
 * Seeds the shared backend: store, UK region + tax, sales channels (sleep live,
 * studio/ritual placeholders), UK stock location, Tracked 48 delivery, the
 * storefront API key, pillar tags, the Sleep catalogue and a B2B stub.
 *
 * Safe to run twice: if the UK region already exists it stops and says so.
 * Use `npm run db:reset` for a clean start, `npm run settings:apply` to change
 * delivery price/threshold or the VAT switch on an existing database.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createCustomerGroupsWorkflow,
  createInventoryLevelsWorkflow,
  createPriceListsWorkflow,
  createProductTagsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import {
  catalog as defaultCatalog,
  Catalog,
  DeliveryZone,
  deliveryCountries,
  kitComponent,
  planCatalog,
  ProductPlan,
  VariantPlan,
} from "./catalog"
import { syncChannelSettings } from "./channel-settings"
import { syncOffers } from "./offers"
import {
  B2B_CUSTOMER_GROUP,
  B2B_PRICE_LIST,
  BRAND_NAME,
  COMPANY_NAME,
  PILLAR_TAGS,
  REGION_NAME,
  SALES_CHANNELS,
  SHIPPING_PROFILE_NAME,
  STOCK_LOCATION_NAME,
  stripeConfig,
  taxRateFor,
} from "./settings"

/** Shipping option type code per delivery zone, e.g. tracked-48-je. apply-settings matches on it. */
export const shippingTypeCode = (zone: DeliveryZone) => `tracked-48-${zone.code}`

/** Manual "system" payment is for local dev and tests only, never production. */
export function paymentProviderIds(): string[] {
  const ids: string[] = []
  if (stripeConfig()) ids.push("pp_stripe_stripe")
  const allowManual =
    process.env.NODE_ENV !== "production" || process.env.ENABLE_MANUAL_PAYMENT === "true"
  if (allowManual) ids.push("pp_system_default")
  return ids
}

/** Zone prices: flat rate, plus £0 once the items total reaches the free-delivery threshold. */
export function deliveryPrices(c: Catalog, zone: DeliveryZone) {
  return [
    { currency_code: "gbp", amount: zone.price_gbp },
    {
      currency_code: "gbp",
      amount: 0,
      rules: [
        {
          attribute: "item_total",
          operator: "gte" as const,
          value: c.delivery.free_delivery_threshold_gbp,
        },
      ],
    },
  ]
}

export type SeedResult = {
  skipped: boolean
  regionId: string
  salesChannelIds: Record<string, string>
  publishableKey: string
  stockLocationId: string
  shippingOptionIds: string[]
  productIds: string[]
}

export async function seedStore(
  container: MedusaContainer,
  c: Catalog = defaultCatalog
): Promise<SeedResult> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const regionService = container.resolve(Modules.REGION)
  const salesChannelService = container.resolve(Modules.SALES_CHANNEL)
  const storeService = container.resolve(Modules.STORE)
  const fulfillmentService = container.resolve(Modules.FULFILLMENT)

  const existing = await regionService.listRegions({ name: REGION_NAME })
  if (existing.length) {
    logger.info(`Seed: "${REGION_NAME}" region already exists. Skipping (use npm run db:reset for a clean start).`)
    return {
      skipped: true,
      regionId: existing[0].id,
      salesChannelIds: {},
      publishableKey: "",
      stockLocationId: "",
      shippingOptionIds: [],
      productIds: [],
    }
  }

  // 1. Sales channels: sleep live, studio + ritual as disabled placeholders.
  logger.info("Seed: sales channels")
  const existingChannels = await salesChannelService.listSalesChannels({
    name: SALES_CHANNELS.map((s) => s.name),
  })
  const missing = SALES_CHANNELS.filter((s) => !existingChannels.some((e) => e.name === s.name))
  const { result: createdChannels } = missing.length
    ? await createSalesChannelsWorkflow(container).run({
        input: { salesChannelsData: missing.map((s) => ({ ...s })) },
      })
    : { result: [] as typeof existingChannels }
  const channels = [...existingChannels, ...createdChannels]
  const salesChannelIds = Object.fromEntries(channels.map((ch) => [ch.name, ch.id]))
  const storeChannelId = salesChannelIds[c.sales_channel]
  if (!storeChannelId) throw new Error(`Sales channel "${c.sales_channel}" missing`)

  // 1b. Marketplace channels for this store (e.g. sleep-tiktok-shop), inactive placeholders.
  //     Orders placed on the marketplace get imported into these channels.
  const marketplaceIds: string[] = []
  for (const m of c.marketplace_channels ?? []) {
    const [found] = await salesChannelService.listSalesChannels({ name: m.name })
    const channel =
      found ??
      (
        await createSalesChannelsWorkflow(container).run({
          input: {
            salesChannelsData: [
              { name: m.name, description: m.description, is_disabled: true },
            ],
          },
        })
      ).result[0]
    salesChannelIds[m.name] = channel.id
    marketplaceIds.push(channel.id)
  }

  // 2. Store: GBP only, sleep as the default channel.
  logger.info("Seed: store settings")
  const [store] = await storeService.listStores()
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        name: COMPANY_NAME,
        supported_currencies: [{ currency_code: "gbp", is_default: true }],
        default_sales_channel_id: storeChannelId,
      },
    },
  })

  // 3. Region: UK, GBP, prices VAT-inclusive.
  logger.info("Seed: UK region")
  const { result: regions } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: REGION_NAME,
          currency_code: "gbp",
          countries: deliveryCountries(c),
          automatic_taxes: true,
          is_tax_inclusive: true,
          payment_providers: paymentProviderIds(),
        },
      ],
    },
  })
  const region = regions[0]

  // 4. Tax: one tax region per delivery country, rate from the VAT switch (0% while not registered).
  logger.info("Seed: tax regions")
  await createTaxRegionsWorkflow(container).run({
    input: deliveryCountries(c).map((country_code) => ({
      country_code,
      provider_id: "tp_system",
      default_tax_rate: taxRateFor(country_code),
    })),
  })

  // 5. Stock location + fulfilment.
  logger.info("Seed: UK stock location and delivery")
  const { result: locations } = await createStockLocationsWorkflow(container).run({
    input: {
      locations: [
        { name: STOCK_LOCATION_NAME, address: { city: "", country_code: "GB", address_1: "" } },
      ],
    },
  })
  const location = locations[0]
  await updateStoresWorkflow(container).run({
    input: { selector: { id: store.id }, update: { default_location_id: location.id } },
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  const profiles = await fulfillmentService.listShippingProfiles({ type: "default" })
  const shippingProfile =
    profiles[0] ??
    (
      await createShippingProfilesWorkflow(container).run({
        input: { data: [{ name: SHIPPING_PROFILE_NAME, type: "default" }] },
      })
    ).result[0]

  const fulfillmentSet = await fulfillmentService.createFulfillmentSets({
    name: `${STOCK_LOCATION_NAME} delivery`,
    type: "shipping",
    service_zones: c.delivery.zones.map((zone) => ({
      name: zone.name,
      geo_zones: zone.countries.map((country_code) => ({ country_code, type: "country" as const })),
    })),
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })

  const { result: shippingOptions } = await createShippingOptionsWorkflow(container).run({
    input: c.delivery.zones.map((zone) => ({
      name: c.delivery.option_name,
      price_type: "flat" as const,
      provider_id: "manual_manual",
      service_zone_id: fulfillmentSet.service_zones.find((sz) => sz.name === zone.name)!.id,
      shipping_profile_id: shippingProfile.id,
      type: { label: c.delivery.option_name, description: zone.description, code: shippingTypeCode(zone) },
      prices: deliveryPrices(c, zone),
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
        { attribute: "is_return", value: "false", operator: "eq" as const },
      ],
    })),
  })

  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: location.id, add: [storeChannelId, ...marketplaceIds] },
  })

  // 6. Publishable API key for the Sleep storefront (scoped to the sleep channel).
  logger.info("Seed: storefront API key")
  const {
    result: [apiKey],
  } = await createApiKeysWorkflow(container).run({
    input: { api_keys: [{ title: `${BRAND_NAME} storefront (${c.sales_channel})`, type: "publishable", created_by: "" }] },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: apiKey.id, add: [storeChannelId] },
  })

  // 7. Pillar tags (rest / movement / ritual).
  const { data: existingTags } = await query.graph({
    entity: "product_tag",
    fields: ["id", "value"],
    filters: { value: [...PILLAR_TAGS] },
  })
  const newTags = PILLAR_TAGS.filter((t) => !existingTags.some((e: { value: string }) => e.value === t))
  const { result: createdTags } = newTags.length
    ? await createProductTagsWorkflow(container).run({
        input: { product_tags: newTags.map((value) => ({ value })) },
      })
    : { result: [] as { id: string; value: string }[] }
  const tags = [...existingTags, ...createdTags] as { id: string; value: string }[]
  const pillarTag = tags.find((t) => t.value === `pillar:${c.pillar}`)
  if (!pillarTag) throw new Error(`Missing tag pillar:${c.pillar}`)

  // 8. Products from the data file. Plain products first, then kits (the Pair),
  //    which point at the single pillowcase's inventory items.
  logger.info("Seed: products")
  const plan = planCatalog(c)
  const toInput = (p: ProductPlan, kitItems?: (v: VariantPlan) => { inventory_item_id: string; required_quantity: number }[]) => ({
    title: p.title,
    subtitle: p.subtitle,
    description: p.description,
    handle: p.handle,
    weight: p.weight_g,
    material: p.material,
    origin_country: p.origin_country ?? undefined,
    hs_code: p.hs_code ?? undefined,
    images: p.images.map((url) => ({ url })),
    thumbnail: p.images[0],
    status: ProductStatus.PUBLISHED,
    shipping_profile_id: shippingProfile.id,
    tag_ids: [pillarTag.id],
    metadata: {
      ...p.metadata,
      ...(p.badge ? { badge: p.badge } : {}),
      pillar: c.pillar,
      store: c.sales_channel,
      condition: c.feed.condition,
    },
    options: p.options,
    variants: p.variants.map((v) => ({
      title: v.title,
      sku: v.sku,
      ean: v.gtin ?? undefined,
      material: p.material,
      options: v.options,
      manage_inventory: true,
      metadata: { storefront_id: v.storefront_id },
      prices: [{ currency_code: "gbp", amount: v.price_gbp }],
      ...(kitItems ? { inventory_items: kitItems(v) } : {}),
    })),
    sales_channels: [storeChannelId, ...marketplaceIds].map((id) => ({ id })),
  })

  const { result: products } = await createProductsWorkflow(container).run({
    input: { products: plan.filter((p) => !p.kit).map((p) => toInput(p)) },
  })

  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "sku", "product.handle", "inventory_items.inventory_item_id"],
    filters: { product_id: products.map((p) => p.id) },
  })
  const inventoryBySku = Object.fromEntries(
    variants.map((v: any) => [v.sku, v.inventory_items?.[0]?.inventory_item_id as string])
  )

  const kits = plan.filter((p) => p.kit)
  const { result: kitProducts } = kits.length
    ? await createProductsWorkflow(container).run({
        input: {
          products: kits.map((p) => {
            const base = plan.find((b) => b.handle === p.kit!.handle)!
            return toInput(p, (v) => [
              {
                inventory_item_id: inventoryBySku[kitComponent(base, v)!.sku],
                required_quantity: p.kit!.quantity,
              },
            ])
          }),
        },
      })
    : { result: [] as typeof products }

  // 9. Opening stock (placeholder quantities until the first batch lands). Kits have none of their own.
  const stockByHandle = Object.fromEntries(plan.map((p) => [p.handle, p.stock_per_variant]))
  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: variants.flatMap((v: any) =>
        (v.inventory_items ?? []).map((ii: { inventory_item_id: string }) => ({
          location_id: location.id,
          inventory_item_id: ii.inventory_item_id,
          stocked_quantity: stockByHandle[v.product.handle] ?? 0,
        }))
      ),
    },
  })

  // 9b. Per-store settings on the channel (launch date, dice-roll dates).
  await syncChannelSettings(container, c)

  // 9c. Launch offers (automatic promotions, sleep channel only).
  await syncOffers(container, c)

  // 10. B2B stub: studios buy at trade prices. Draft list, no prices yet.
  logger.info("Seed: B2B customer group + price list stub")
  const {
    result: [group],
  } = await createCustomerGroupsWorkflow(container).run({
    input: { customersData: [{ name: B2B_CUSTOMER_GROUP }] },
  })
  await createPriceListsWorkflow(container).run({
    input: {
      price_lists_data: [
        {
          title: B2B_PRICE_LIST,
          description: "Trade prices for studios (Studio store). Draft until the owner sets prices.",
          type: "override",
          status: "draft",
          rules: { "customer.groups.id": [group.id] },
          prices: [],
        },
      ],
    },
  } as any)

  logger.info(`Seed: done. Publishable key: ${apiKey.token}`)
  return {
    skipped: false,
    regionId: region.id,
    salesChannelIds,
    publishableKey: apiKey.token,
    stockLocationId: location.id,
    shippingOptionIds: shippingOptions.map((o) => o.id),
    productIds: [...products, ...kitProducts].map((p) => p.id),
  }
}
