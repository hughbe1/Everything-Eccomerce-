/**
 * Launch offers from data/sleep-products.json → automatic Medusa promotions.
 *
 * "addon": buy one `buy_handle` (any variant), get one `get_handle` at `price_gbp`
 * (e.g. Silk Sleep Set + second pillowcase for £29, D-024). Shelf prices never
 * change; the cart shows a normal line with a discount. Every offer is limited to
 * the store's sales channel so other brands on this backend are not affected.
 *
 * Safe to re-run: existing promotions (matched by code) are updated in place.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createPromotionsWorkflow, updatePromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { Catalog, Offer, offerDiscount } from "./catalog"

/** At most this many add-on items per order get the add-on price. */
export const MAX_ADDONS_PER_ORDER = 10

export async function syncOffers(container: MedusaContainer, c: Catalog) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const promotionService = container.resolve(Modules.PROMOTION)
  const salesChannelService = container.resolve(Modules.SALES_CHANNEL)

  const [channel] = await salesChannelService.listSalesChannels({ name: c.sales_channel })
  if (!channel) throw new Error(`Sales channel "${c.sales_channel}" missing`)

  const handles = c.offers.flatMap((o) => [o.buy_handle, o.get_handle])
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "handle"],
    filters: { handle: handles },
  })
  const productId = (handle: string) => {
    const p = (products as { id: string; handle: string }[]).find((x) => x.handle === handle)
    if (!p) throw new Error(`Offer product "${handle}" not found. Seed products first.`)
    return p.id
  }

  for (const offer of c.offers) {
    const applicationMethod = addonApplicationMethod(c, offer, productId)
    const status = offer.active ? "active" : "inactive"
    const [existing] = await promotionService.listPromotions({ code: offer.code })

    if (existing) {
      await updatePromotionsWorkflow(container).run({
        input: {
          promotionsData: [
            { id: existing.id, status, application_method: { value: applicationMethod.value } },
          ],
        },
      })
    } else {
      await createPromotionsWorkflow(container).run({
        input: {
          promotionsData: [
            {
              code: offer.code,
              type: "buyget",
              status,
              is_automatic: true,
              is_tax_inclusive: true,
              application_method: applicationMethod,
              rules: [{ attribute: "sales_channel_id", operator: "eq", values: [channel.id] }],
            },
          ],
        },
      })
    }
    logger.info(`Offer ${offer.code}: ${offer.get_handle} at £${offer.price_gbp} with ${offer.buy_handle} (${status})`)
  }
}

function addonApplicationMethod(c: Catalog, offer: Offer, productId: (h: string) => string) {
  return {
    type: "fixed" as const,
    target_type: "items" as const,
    allocation: "each" as const,
    value: offerDiscount(c, offer),
    currency_code: "gbp",
    max_quantity: MAX_ADDONS_PER_ORDER,
    buy_rules_min_quantity: 1,
    apply_to_quantity: 1,
    buy_rules: [{ attribute: "items.product.id", operator: "eq" as const, values: [productId(offer.buy_handle)] }],
    target_rules: [{ attribute: "items.product.id", operator: "eq" as const, values: [productId(offer.get_handle)] }],
  }
}
