import { defineMiddlewares } from "@medusajs/framework/http"

/**
 * Shared middleware file (Medusa reads only this one). Other agents: add your own routes to the list.
 * - /hooks/tiktok-shop (channels, A10): keep the raw body so the webhook signature can be checked.
 */
export default defineMiddlewares({
  routes: [{ matcher: "/hooks/tiktok-shop", method: ["POST"], bodyParser: { preserveRawBody: true } }],
})
