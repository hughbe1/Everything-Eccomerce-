import { defineConfig, loadEnv } from "@medusajs/framework/utils"
import { BRAND_NAME, stripeConfig } from "./src/lib/settings"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

const stripe = stripeConfig()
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
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === "true",
    backendUrl: process.env.MEDUSA_BACKEND_URL,
  },
  modules: [
    ...redisModules,
    // Channels (agent A10): TikTok Shop sync tables, ad-event log and alerts. Always registered so
    // its tables exist; every connector inside stays off until its env flag + credentials are set.
    { resolve: "./src/modules/channels" },
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: stripe
          ? [{ resolve: "@medusajs/medusa/payment-stripe", id: "stripe", options: stripe }]
          : [],
      },
    },
  ],
})

// Surfaced in logs so it is obvious which brand config is loaded.
if (process.env.NODE_ENV !== "test") console.info(`[config] brand: ${BRAND_NAME}`)
