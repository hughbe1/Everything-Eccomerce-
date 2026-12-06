# Environment variables (names only)

> **No values in this file, ever.** Real values are typed or pasted into the provider's dashboard (Vercel, Coolify, Supabase, GitHub). Locally, pull them with `vercel env pull` instead of copying them by hand.
> Status: ✅ in the code today · 🔜 planned, confirm the exact name in the app's `.env.example` when that app merges.
> 🔒 = secret (server only, never `NEXT_PUBLIC_`). Everything else is safe to show in a browser.

## Where things run
| App | Folder | Host | Environments |
|---|---|---|---|
| Storefront | `store/storefront` | Vercel project `storefront` | **Production** (production branch) · **Preview** = staging (every PR and other branches) · Development (local) |
| Waitlist | `store/waitlist` | Vercel project `waitlist` | Production · Preview · Development |
| Medusa server | `store/backend` | Coolify app `medusa-server` on the Hetzner server | Coolify environments `production` and `staging` (`medusa-staging`) |
| Medusa worker | `store/backend` | Coolify app `medusa-worker` | `production` only (staging runs the server in "shared" mode) |
| Redis | — | Coolify Redis database | one per environment |
| Metabase | — | Coolify Metabase service (same server) | production only, see `infra/METABASE.md` |
| Postgres | — | Supabase | `sleep-production` (Pro org, daily backups) · `sleep-staging` (Free org) |
| Data importer | `data/` | owner's Mac / CI | local only |

## 1. Storefront (Vercel project `storefront`)
| Name | 🔒 | Staging (Preview) | Production | Status / notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_STORE_ID` | | `sleep` | `sleep` | ✅ |
| `NEXT_PUBLIC_BRAND_NAME` | | working name | final brand name | ✅ One place to change the brand |
| `STRIPE_SECRET_KEY` | 🔒 | Stripe **test** key (`sk_test_` or restricted `rk_test_`) | test key until go-live, then the **live** key | ✅ Without it, production returns "payments unavailable" (503). Previews also run as production builds on Vercel, so Preview needs the test key too |
| `SITE_URL` | | leave **unset** (uses the preview URL) | `https://<domain>` (until the domain exists: the `*.vercel.app` URL) | ✅ Stripe success/cancel URLs |
| `MOCK_PAYMENT_SIGNING_KEY` | 🔒 | **not set** | **never set** | ✅ Local dev only. Generated on your Mac by a command (OWNER-SETUP step 6), never pasted |
| `STRIPE_WEBHOOK_SECRET` | 🔒 | test webhook signing secret | live webhook signing secret | 🔜 When the checkout webhook is built |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | | `https://api-staging.<domain>` | `https://api.<domain>` | 🔜 When the storefront talks to Medusa |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | | staging key from Medusa admin | production key | 🔜 Publishable, not secret |
| `PAYPAL_CLIENT_ID` | | sandbox | live | 🔜 Payments agent |

## 2. Waitlist (Vercel project `waitlist`)
| Name | 🔒 | Staging (Preview) | Production | Status / notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_BRAND_NAME` | | working name | final brand name | 🔜 |
| `SITE_URL` | | unset | `https://<domain>` | 🔜 canonical URLs, sitemap |
| `SUPABASE_URL` | | `sleep-staging` project URL | `sleep-production` project URL | 🔜 |
| `SUPABASE_SERVICE_ROLE_KEY` | 🔒 | staging service key | production service key | 🔜 Server route only. Never in the browser |
| `KLAVIYO_API_KEY` | 🔒 | unset (sync off) | private API key | 🔜 Optional; sync is off when unset |
| `KLAVIYO_LIST_ID` | | unset | list id | 🔜 |

## 3. Medusa server and worker (Coolify on Hetzner, both apps)
Set the same values on `medusa-server` and `medusa-worker` (Coolify → resource → Environment Variables; tick "Is build variable?" only for `NODE_ENV`). Staging = `medusa-staging`.

| Name | 🔒 | Server | Worker | Staging | Production | Notes |
|---|---|---|---|---|---|---|
| `NODE_ENV` | | ✓ | ✓ | `production` | `production` | Also set in the Docker image |
| `MEDUSA_WORKER_MODE` | | `server` (staging: `shared`) | `worker` | `shared` | `server` / `worker` | A1 must read it in `medusa-config.ts` |
| `DISABLE_MEDUSA_ADMIN` | | `false` | `true` | | | Worker doesn't serve the admin |
| `MEDUSA_BACKEND_URL` | | ✓ | ✓ | `https://api-staging.<domain>` | `https://api.<domain>` | |
| `DATABASE_URL` | 🔒 | ✓ | ✓ | Supabase **staging** session-pooler string | Supabase **production** session-pooler string | Session pooler = IPv4 and works with Medusa |
| `REDIS_URL` | 🔒 | ✓ | ✓ | redis-staging internal URL | redis internal URL | Copy from Coolify's Redis resource (internal URL, not public) |
| `JWT_SECRET` | 🔒 | ✓ | ✓ | random, staging only | random, production only | `openssl rand -hex 32` on your Mac, paste straight into Coolify |
| `COOKIE_SECRET` | 🔒 | ✓ | ✓ | random | random | as above |
| `STORE_CORS` | | ✓ | | staging + preview URLs | `https://<domain>` | |
| `ADMIN_CORS` | | ✓ | | staging URL | `https://api.<domain>` | |
| `AUTH_CORS` | | ✓ | | both of the above | both of the above | |
| `BRAND_NAME` | | ✓ | ✓ | working name | final name | |
| `STRIPE_API_KEY` | 🔒 | ✓ | ✓ | test key | live key at go-live | Refunds for the dice roll run on the worker |
| `STRIPE_WEBHOOK_SECRET` | 🔒 | ✓ | | test | live | |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` | 🔒 | ✓ | ✓ | sandbox | live | 🔜 Payments agent picks the plugin and names |
| `DICE_PROMO_ENABLED` / `DICE_PROMO_START` / `DICE_PROMO_END` | | ✓ | ✓ | as testing needs | per promotion terms | 🔜 |
| `DICE_FORCE_ROLL` | | — | — | local tests only | **never set** | Code refuses it in production |
| `RESEND_API_KEY` | 🔒 | ✓ | ✓ | staging key (sending domain) | production key | 🔜 order emails |
| `RESEND_FROM` | | ✓ | ✓ | `orders@send.<domain>` | same | 🔜 |
| `S3_FILE_URL` / `S3_BUCKET` / `S3_REGION` / `S3_ENDPOINT` | | ✓ | ✓ | staging bucket | production bucket | 🔜 Only if images move to R2/Supabase Storage |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | 🔒 | ✓ | ✓ | staging | production | 🔜 |
| `PORT` | | `9000` (default) | — | | | Coolify's port setting must match |

## 3b. Sales channels: Meta and TikTok (D-028) · all 🔜, added once the accounts exist
Browser pixels load **only after the shopper accepts marketing cookies**. Server events (Conversions API, Events API) are recommended from the **Medusa worker** on `order.placed`, sent with the same `event_id` as the browser event so each platform de-duplicates them. Staging uses each platform's **test event code**, so test orders never count as real conversions.

**Storefront (Vercel)**
| Name | 🔒 | Staging (Preview) | Production | Notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_META_PIXEL_ID` | | unset (no pixel on previews) | Meta Pixel ID (a "dataset" in newer screens) | Public by design |
| `NEXT_PUBLIC_TIKTOK_PIXEL_ID` | | unset | TikTok pixel ID | Public by design |

**Medusa server + worker (Coolify)**
| Name | 🔒 | Staging | Production | Notes |
|---|---|---|---|---|
| `META_PIXEL_ID` | | same Pixel ID as production | Meta Pixel ID | Conversions API target |
| `META_CAPI_ACCESS_TOKEN` | 🔒 | same token | token generated in Events Manager | Conversions API |
| `META_TEST_EVENT_CODE` | | test code from Events Manager → Test events | **never set** | Routes staging events to the test view |
| `META_CATALOG_ID` | | test catalogue ID | Commerce Manager catalogue ID | Catalogue sync from Medusa |
| `META_CATALOG_ACCESS_TOKEN` | 🔒 | system-user token | system-user token | Only if we push via the Catalog API; a scheduled feed URL needs no token |
| `TIKTOK_PIXEL_ID` | | same pixel ID | pixel ID | Events API target |
| `TIKTOK_EVENTS_API_ACCESS_TOKEN` | 🔒 | same token | token generated in TikTok Events Manager | Events API |
| `TIKTOK_TEST_EVENT_CODE` | | test code from Events Manager | **never set** | |
| `TIKTOK_SHOP_APP_KEY` | | sandbox app key | Partner Center app key | TikTok Shop Open API: product sync out, orders back into Medusa |
| `TIKTOK_SHOP_APP_SECRET` | 🔒 | sandbox | production | Signs API requests |
| `TIKTOK_SHOP_ACCESS_TOKEN` / `TIKTOK_SHOP_REFRESH_TOKEN` | 🔒 | sandbox | production | From the shop's authorisation; refresh token renews it. Better stored in the database than in env, final call goes to the builder |
| `TIKTOK_SHOP_CIPHER` | | sandbox | shop cipher returned at authorisation | Identifies our shop in API calls |

## 3c. Metabase (Coolify service on the Hetzner server)
Full list and set-up: `infra/METABASE.md` §4. `MB_DB_TYPE`, `MB_DB_HOST`, `MB_DB_PORT`, `MB_DB_DBNAME`, `MB_DB_USER`, `MB_DB_PASS` 🔒, `MB_ENCRYPTION_SECRET_KEY` 🔒, `MB_SITE_URL`, `JAVA_OPTS`, `MB_ANON_TRACKING_ENABLED`. Database user for dashboards: `metabase_reader` (read-only, `analytics` schema only; its password is entered in Metabase's admin screen).

## 4. Data layer (local only)
| Name | 🔒 | Where | Notes |
|---|---|---|---|
| `DATABASE_URL` | 🔒 | owner's Mac, `data/.env` (git-ignored) | Start with the **staging** project. Point at production only for the real import |

## 5. GitHub Actions
- Repository **variable** (not a secret) `UPTIME_URLS`: space-separated URLs checked every 10 min by `.github/workflows/uptime.yml`.

CI needs **no secrets**: it uses a throwaway Postgres and Redis inside the run. Dependabot needs none.

## 6. Supabase settings (not variables, but must be on)
- `sleep-production`: org on **Pro** → daily backups (7 days) are automatic. Check "Database → Backups" shows a backup the day after upgrading.
- Both projects: region **Central EU (Frankfurt)**. Turn on "Enforce SSL".
- Copy connection strings from **Connect → Session pooler**, not "Direct connection".
