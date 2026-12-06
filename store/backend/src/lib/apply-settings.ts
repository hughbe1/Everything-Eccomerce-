/**
 * Re-applies the business switches to an existing database:
 * - delivery zone prices and the free-delivery threshold (data/sleep-products.json)
 * - the VAT switch (VAT_REGISTERED) on every tax region
 * - per-store channel settings (launch date, dice-roll dates)
 * - launch offers (add-on price, on/off)
 * - which payment providers the UK region offers (Stripe when a key is set)
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  updateRegionsWorkflow,
  updateShippingOptionsWorkflow,
  updateTaxRatesWorkflow,
} from "@medusajs/medusa/core-flows"
import { catalog as defaultCatalog, Catalog } from "./catalog"
import { REGION_NAME, taxRateFor, VAT_REGISTERED } from "./settings"
import { deliveryPrices, paymentProviderIds, shippingTypeCode } from "./seed-store"
import { syncChannelSettings } from "./channel-settings"
import { syncOffers } from "./offers"

export async function applySettings(container: MedusaContainer, c: Catalog = defaultCatalog) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const taxService = container.resolve(Modules.TAX)
  const regionService = container.resolve(Modules.REGION)

  const [region] = await regionService.listRegions({ name: REGION_NAME })
  if (!region) throw new Error(`Region "${REGION_NAME}" not found. Run npm run seed first.`)

  await updateRegionsWorkflow(container).run({
    input: {
      selector: { id: region.id },
      update: { is_tax_inclusive: true, payment_providers: paymentProviderIds() },
    },
  })

  const taxRegions = (await taxService.listTaxRegions({})).filter((t) => !t.parent_id)
  for (const taxRegion of taxRegions) {
    const rates = (await taxService.listTaxRates({ tax_region_id: taxRegion.id })).filter((r) => r.is_default)
    if (!rates.length) continue
    await updateTaxRatesWorkflow(container).run({
      input: { selector: { id: rates.map((r) => r.id) }, update: taxRateFor(taxRegion.country_code!) },
    })
  }

  const { data: options } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "type.code"],
  })
  for (const zone of c.delivery.zones) {
    const matching = options.filter((o: any) => o.type?.code === shippingTypeCode(zone))
    if (!matching.length) {
      logger.warn(`No shipping option for zone "${zone.name}". New zones are created by the seed (fresh DB) or in Admin.`)
    }
    for (const option of matching) {
      await updateShippingOptionsWorkflow(container).run({
        input: [{ id: option.id, prices: deliveryPrices(c, zone) }],
      })
    }
  }

  await syncChannelSettings(container, c)
  await syncOffers(container, c)

  logger.info(
    `Settings applied: VAT-registered ${VAT_REGISTERED}, ${c.delivery.zones.length} delivery zones (free from £${c.delivery.free_delivery_threshold_gbp}), launch ${c.channel.launch_date}, payments: ${paymentProviderIds().join(", ")}`
  )
}
