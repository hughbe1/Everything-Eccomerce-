/**
 * Writes per-store settings (launch date, dice-roll on/off and dates) into the
 * store's sales channel metadata, merged with whatever is already there.
 * Readers: the storefront and the dice-roll promotion (A2), per sales channel.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { updateSalesChannelsWorkflow } from "@medusajs/medusa/core-flows"
import { Catalog, channelMetadata } from "./catalog"

export async function syncChannelSettings(container: MedusaContainer, c: Catalog) {
  const [channel] = await container
    .resolve(Modules.SALES_CHANNEL)
    .listSalesChannels({ name: c.sales_channel })
  if (!channel) throw new Error(`Sales channel "${c.sales_channel}" missing`)
  await updateSalesChannelsWorkflow(container).run({
    input: {
      selector: { id: channel.id },
      update: { metadata: { ...(channel.metadata ?? {}), ...channelMetadata(c) } },
    },
  })
}
