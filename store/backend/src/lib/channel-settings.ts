/**
 * Writes per-store settings (launch date, dice-roll on/off and dates) into the
 * store's sales channel metadata, and marketplace channels' metadata (store, pillar, source; no dice settings, D-031), merged with whatever is already there.
 * Readers: the storefront and the dice-roll promotion (A2), per sales channel.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { updateSalesChannelsWorkflow } from "@medusajs/medusa/core-flows"
import { Catalog, channelMetadata, marketplaceChannelMetadata } from "./catalog"

export async function syncChannelSettings(container: MedusaContainer, c: Catalog) {
  const service = container.resolve(Modules.SALES_CHANNEL)
  const targets: [string, Record<string, unknown>, string[]][] = [
    [c.sales_channel, channelMetadata(c), []],
    // Marketplace channels never carry dice settings (D-031); remove any left from older seeds.
    ...(c.marketplace_channels ?? []).map(
      (m) => [m.name, marketplaceChannelMetadata(c, m), ["dice_roll"]] as [string, Record<string, unknown>, string[]]
    ),
  ]
  for (const [name, metadata, drop] of targets) {
    const [channel] = await service.listSalesChannels({ name })
    if (!channel) throw new Error(`Sales channel "${name}" missing`)
    const merged: Record<string, unknown> = { ...(channel.metadata ?? {}), ...metadata }
    for (const key of drop) merged[key] = "" // Medusa deletes metadata keys set to ""
    await updateSalesChannelsWorkflow(container).run({
      input: { selector: { id: channel.id }, update: { metadata: merged } },
    })
  }
}
