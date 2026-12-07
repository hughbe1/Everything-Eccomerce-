import { Module } from "@medusajs/framework/utils"
import ChannelsModuleService from "./service"

/** Sales-channel connectors: TikTok Shop sync, ad-platform server events, sync state and alerts. */
export const CHANNELS_MODULE = "channels"

export default Module(CHANNELS_MODULE, { service: ChannelsModuleService })
