/**
 * Writes per-store settings (launch date, dice-roll on/off and dates) into the
 * store's sales channel metadata, and marketplace channels' metadata (source, dice off), merged with whatever is already there.
 * Readers: the storefront and the dice-roll promotion (A2), per sales channel.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { updateSalesChannelsWorkflow } from "@medusajs/medusa/core-flows"
import { Catalog, channelMetadata, marketplaceChannelMetadata } from "./catalog"

export async function syncChannelSettings(container: MedusaContainer, c: Catalog) {
  const service = container.resolve(Modules.SALES_CHANNEL)
  const targets: [string, Record<string, unknown>][] = [
    [c.sales_channel, channelMetadata(c)],
    ...(c.marketplace_channels ?? []).map((m) => [m.name, marketplaceChannelMetadata(c, m)] as [string, Record<string, unknown>]),
  ]
  for (const [name, metadata] of targets) {
    const [channel] = await service.listSalesChannels({ name })
    if (!channel) throw new Error(`Sales channel "${name}" missing`)
    await updateSalesChannelsWorkflow(container).run({
      input: { selector: { id: channel.id }, update: { metadata: { ...(channel.metadata ?? {}), ...metadata } } },
    })
  }
}
