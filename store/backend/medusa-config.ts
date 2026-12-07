import { defineConfig, loadEnv } from "@medusajs/framework/utils"
import { BRAND_NAME, stripeConfig } from "./src/lib/settings"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

const stripe = stripeConfig()
// PayPal (agent A2): @easypayment/medusa-payment-paypal, chosen in handover/notes/payments.md.
// Off unless PAYPAL_ENABLED=true. Credentials are entered in Admin → Settings → PayPal (manual
// credentials, Sandbox) and stored encrypted with PAYPAL_ENCRYPTION_KEY; nothing secret lives in env or git.
const paypalEnabled = ["1", "true", "yes", "on"].includes((process.env.PAYPAL_ENABLED || "").toLowerCase())
if (paypalEnabled && process.env.NODE_ENV === "production" && !process.env.PAYPAL_ENCRYPTION_KEY) {
  throw new Error("PAYPAL_ENABLED=true in production needs PAYPAL_ENCRYPTION_KEY so PayPal secrets are stored encrypted.")
}
// Tests always run in-memory so CI needs only Postgres.
const redisUrl = process.env.NODE_ENV === "test" ? undefined : process.env.REDIS_URL

// Redis-backed modules when REDIS_URL is set (local docker compose, Railway).
// Without it Medusa falls back to in-memory versions.
const redisModules = redisUrl
  ? [
      { resolve: "@medusajs/medusa/event-bus-redis", options: { redisUrl } },
      { resolve: "@medusajs/medusa/workflow-engine-redis", options: { redis: { redisUrl } } },
      {
        resolve: "@medusajs/medusa/locking",
        options: {
          providers: [
            { resolve: "@medusajs/medusa/locking-redis", id: "locking-redis", is_default: true, options: { redisUrl } },
          ],
        },
      },
    ]
  : []

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl,
    workerMode: (process.env.MEDUSA_WORKER_MODE as "shared" | "worker" | "server") || "shared",
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET || "supersecret",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret",
    },
  },
  plugins: paypalEnabled ? [{ resolve: "@easypayment/medusa-payment-paypal", options: {} }] : [],
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === "true",
    backendUrl: process.env.MEDUSA_BACKEND_URL,
  },
  modules: [
    ...redisModules,
    // "Roll a 6" promotion (agent A2): one roll per paid order, refunds on a 6.
    { resolve: "./src/modules/dice-roll" },
    // --- Payment providers (agent A2) ---
    // Stripe: pp_stripe_stripe (cards, Apple Pay, Google Pay, Klarna via automatic payment methods).
    // PayPal: pp_paypal_paypal (PayPal buttons) and pp_paypal_card_paypal_card (PayPal-hosted card fields).
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: [
          ...(stripe ? [{ resolve: "@medusajs/medusa/payment-stripe", id: "stripe", options: stripe }] : []),
          ...(paypalEnabled
            ? [
                {
                  resolve: "@easypayment/medusa-payment-paypal/providers/paypal",
                  id: "paypal",
                  options: {},
                  dependencies: ["paypal_onboarding"],
                },
                {
                  resolve: "@easypayment/medusa-payment-paypal/providers/paypal_card",
                  id: "paypal_card",
                  options: {},
                  dependencies: ["paypal_onboarding"],
                },
              ]
            : []),
        ],
      },
    },
    // --- end payment providers ---
  ],
})

// Surfaced in logs so it is obvious which brand config is loaded.
if (process.env.NODE_ENV !== "test") console.info(`[config] brand: ${BRAND_NAME}`)
