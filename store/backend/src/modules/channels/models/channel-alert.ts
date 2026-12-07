import { model } from "@medusajs/framework/utils"

/** Something the owner must look at (unknown SKU, oversold order, expired token...). */
export const ChannelAlert = model.define("channel_alert", {
  id: model.id({ prefix: "chal" }).primaryKey(),
  channel: model.text(),
  kind: model.text(),
  ref: model.text().nullable(),
  message: model.text(),
  resolved: model.boolean().default(false),
})
