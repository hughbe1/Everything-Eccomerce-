import { model } from "@medusajs/framework/utils"

/** Small key/value store for sync cursors and the last stock pushed per SKU. */
export const ChannelState = model.define("channel_state", {
  id: model.id({ prefix: "chst" }).primaryKey(),
  key: model.text().unique(),
  value: model.json().nullable(),
})
