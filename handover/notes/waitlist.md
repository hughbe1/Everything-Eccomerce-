# A4 · Waitlist: handover notes (2026-12-07)

## Built
- `store/waitlist/`: Next.js 16.5 one-page waitlist (same major/minor as the storefront), styled with tokens copied from `store/storefront/app/globals.css`. Hero, spec strip, the Silk Sleep Set at £59, the dice offer ("1 in 6 chance your order is free, terms to follow"), a "how to read a silk label" guide (momme, 6A grade, mulberry, OEKO-TEX lookup), a second form, footer.
- Email capture: unticked required consent box. Wording follows `marketing/email/00-README` and names the brand + "run by Quiet Space Ltd": "Yes, email me about {BRAND}'s launch, new products and offers. {BRAND} is run by Quiet Space Ltd. I can unsubscribe at any time." + privacy link.
- API `POST /api/waitlist`: per-IP rate limit (in memory, IP never stored), honeypot, min fill time, email validation/lowercasing, UTM cleaning, insert via Supabase REST (service key, server only), duplicate sign-ups ignored silently. **Mock mode** with no keys: logs a masked row.
- Optional Klaviyo sync (env-guarded; failure never blocks sign-up).
- SEO: title/description/canonical, Open Graph + Twitter card (set.jpg), robots.txt (blocks /api/), sitemap.xml.
- `data/migrations/0001_waitlist.sql`: `marketing.waitlist` with `store_id` (default 'sleep') and `pillar` ('rest'), unique (store_id, email), RLS on, no anon access, Supabase-only grants guarded so it also runs on plain Postgres.
- No counts, timers, scarcity, referral prizes, perk or dice dates. AI images labelled on the image and in the footer. No tracking pixels or cookies.

## How to run / test
See `store/waitlist/README.md`. Tested locally (mock mode): valid sign-up → ok + masked log with UTM; no consent → 400; bad email → 400; honeypot → fake ok; 6th request in 10 min → 429. Lint, typecheck and build pass. **Not tested:** the SQL against a real Postgres (no Postgres available here) and the live Supabase/Klaviyo calls.

## For A5 (data)
Table + columns are documented in `store/waitlist/README.md` § Data. Personal data = `email` only. Suggested privacy-safe view (A5 owns it):
```sql
create view analytics.waitlist_signups_daily as
select store_id, pillar, date_trunc('day', created_at)::date as day,
       coalesce(utm_source, '(direct)') as utm_source, utm_medium, utm_campaign, source,
       count(*) as signups
from marketing.waitlist where unsubscribed_at is null
group by 1,2,3,4,5,6,7;
```

## Left / known limits
- Rate limit is per server instance (fine for a waitlist; use Upstash/Vercel KV if abused).
- Unsubscribes are not synced back from Klaviyo into `unsubscribed_at` yet (needs a webhook or a weekly export; automation agent).
- Privacy link defaults to this app's `/privacy` summary until the storefront publishes `/policies/privacy`; then set `NEXT_PUBLIC_PRIVACY_URL`.
- Images are the prototype's AI mock-ups; swap for sample photos when they exist (brand.md §3).
- Klaviyo API revision `2024-10-15` in `lib/klaviyo.ts`: re-verify on developers.klaviyo.com before go-live.
- Storefront brand config says free delivery over £35, HANDOVER says over £50: the page avoids naming a threshold. Coordinator to reconcile.

## Owner tasks
1. Supabase: run `data/migrations/0001_waitlist.sql` in the SQL editor, then Settings → API → **Exposed schemas: add `marketing`** (needed for the REST insert). (10 min)
2. Vercel: new project, root `store/waitlist`, add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` (and `NEXT_PUBLIC_BRAND_NAME` once the name is final). (15 min)
3. Optional: Klaviyo free account, create a list, add `KLAVIYO_API_KEY` (private key, scope: subscriptions/lists write) + `KLAVIYO_LIST_ID`. (15 min)
4. Test: sign up once with `?utm_source=test`, check the row in Supabase, then delete it. (5 min)
5. Use UTM links per channel: `?utm_source=tiktok|instagram|facebook&utm_medium=organic|paid&utm_content=<video id>`.

## Proposed entries (coordinator to log)
- Decision (proposed): waitlist table is unique per (store_id, email), so one person can join several Quiet Space brands' lists separately; consent is per brand.
