import { model } from "@medusajs/framework/utils"

/**
 * One row per TikTok Shop order we have seen. `tiktok_order_id` is unique, so a webhook
 * and the catch-up job can never both import the same order (handover/notes/backend.md §3b).
 */
export const TikTokShopOrder = model.define("tiktok_shop_order", {
  id: model.id({ prefix: "ttso" }).primaryKey(),
  tiktok_order_id: model.text().unique(),
  medusa_order_id: model.text().nullable(),
  // importing | imported | held | failed | skipped | cancelled
  state: model.text().default("importing"),
  tiktok_status: model.text().nullable(),
  hold_reason: model.text().nullable(),
  tracking_pushed_at: model.dateTime().nullable(),
  tiktok_update_time: model.number().nullable(),
  refunds: model.json().nullable(),
})
