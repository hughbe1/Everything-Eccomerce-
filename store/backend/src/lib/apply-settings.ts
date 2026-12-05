/**
 * Re-applies the business switches to an existing database:
 * - delivery price and free-delivery threshold (data/sleep-products.json)
 * - the VAT switch (VAT_REGISTERED) on the UK tax rate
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
import { REGION_NAME, ukTaxRate } from "./settings"
import { deliveryPrices, paymentProviderIds, SHIPPING_TYPE_CODE } from "./seed-store"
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

  const taxRegion = (await taxService.listTaxRegions({ country_code: "gb" })).find((t) => !t.parent_id)
  if (!taxRegion) throw new Error("UK tax region not found. Run npm run seed first.")
  const rates = (await taxService.listTaxRates({ tax_region_id: taxRegion.id })).filter((r) => r.is_default)
  await updateTaxRatesWorkflow(container).run({
    input: { selector: { id: rates.map((r) => r.id) }, update: ukTaxRate() },
  })

  const { data: options } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "type.code"],
  })
  const delivery = options.filter((o: any) => o.type?.code === SHIPPING_TYPE_CODE)
  for (const option of delivery) {
    await updateShippingOptionsWorkflow(container).run({
      input: [{ id: option.id, prices: deliveryPrices(c) }],
    })
  }

  await syncOffers(container, c)

  logger.info(
    `Settings applied: VAT ${ukTaxRate().rate}%, delivery £${c.delivery.price_gbp} (free from £${c.delivery.free_delivery_threshold_gbp}), payments: ${paymentProviderIds().join(", ")}`
  )
}
