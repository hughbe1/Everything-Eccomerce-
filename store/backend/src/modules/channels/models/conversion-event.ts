import { model } from "@medusajs/framework/utils"

/** One row per (order, platform) server event, so retries never send twice. */
export const ConversionEvent = model.define("conversion_event", {
  id: model.id({ prefix: "cnv" }).primaryKey(),
  order_id: model.text(),
  platform: model.text(), // meta | tiktok
  event_id: model.text(),
  // sent | failed | skipped
  state: model.text(),
  detail: model.text().nullable(),
}).indexes([{ on: ["order_id", "platform"], unique: true }])
