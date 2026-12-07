import { MedusaService } from "@medusajs/framework/utils"
import { ChannelAlert } from "./models/channel-alert"
import { ChannelState } from "./models/channel-state"
import { ConversionEvent } from "./models/conversion-event"
import { TikTokShopOrder } from "./models/tiktok-shop-order"

export default class ChannelsModuleService extends MedusaService({
  TikTokShopOrder,
  ChannelState,
  ChannelAlert,
  ConversionEvent,
}) {
  async getState<T = unknown>(key: string): Promise<T | null> {
    const [row] = await this.listChannelStates({ key })
    return (row?.value as T) ?? null
  }

  async setState(key: string, value: unknown) {
    const [row] = await this.listChannelStates({ key })
    if (row) await this.updateChannelStates({ id: row.id, value: value as Record<string, unknown> })
    else await this.createChannelStates({ key, value: value as Record<string, unknown> })
  }

  /** Records an owner alert once per (channel, kind, ref) while unresolved. */
  async alert(channel: string, kind: string, ref: string | null, message: string) {
    const open = await this.listChannelAlerts({ channel, kind, ref, resolved: false })
    if (open.length) return open[0]
    return this.createChannelAlerts({ channel, kind, ref, message })
  }
}
