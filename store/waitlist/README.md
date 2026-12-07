# Waitlist page

One-page "coming soon" waitlist for the sleep store (D-019, FOUNDATION F1-09). Next.js 16.5 (same as `store/storefront`), deployable to Vercel on its own.

## Run it
```bash
cd store/waitlist
npm install
npm run dev        # http://localhost:3100
npm run lint && npm run typecheck && npm run build
```
With no env vars it runs in **mock mode**: sign-ups are validated and logged to the server console (email masked), nothing is stored. Add the Supabase vars to store for real. See `.env.example` for every variable name.

## How it works
- `app/page.tsx`: the page. Copy only; brand values come from `lib/config.ts` (`NEXT_PUBLIC_BRAND_NAME`, default "Evenfall").
- `components/WaitlistForm.tsx`: email + an **unticked** consent box (required) + privacy link + honeypot. Sends `utm_*` from the page URL.
- `app/api/waitlist/route.ts`: rate limit (5 per IP per 10 min, in memory), honeypot + "filled too fast" bot traps, validation, then insert into `marketing.waitlist` via Supabase REST with the service key (server only). Repeat sign-ups are ignored silently, so the reply never reveals who is on the list. Optional Klaviyo sync when `KLAVIYO_API_KEY` + `KLAVIYO_LIST_ID` are set.
- `app/privacy/page.tsx`: short waitlist privacy summary, used until `NEXT_PUBLIC_PRIVACY_URL` points at the storefront's full notice.
- `app/robots.ts`, `app/sitemap.ts`, Open Graph image `public/img/set.jpg`.
- `app/globals.css`: tokens **copied** from `store/storefront/app/globals.css` (keep in sync by hand).
- No cookies, no analytics or ad pixels on this page.

## Data
Table `marketing.waitlist`, migration `data/migrations/0001_waitlist.sql`.

| Column | Type | Notes |
|---|---|---|
| id | bigint identity | PK |
| store_id | text, default `sleep` | brand/store; unique together with email |
| pillar | text, default `rest` | `rest` / `movement` / `ritual` |
| email | text | lowercased; **personal data** |
| consent_text | text | the exact sentence ticked |
| consented_at | timestamptz | server time of consent |
| source | text | `hero` or `footer` (form position) |
| utm_source, utm_medium, utm_campaign, utm_content, utm_term | text, nullable | lowercased campaign labels |
| unsubscribed_at | timestamptz, nullable | set on opt-out; row kept for suppression |
| created_at | timestamptz | default now() |

Analytics must count through an aggregate view (by store_id, day, utm_source), never read `email`.

## Deploy (Vercel)
New project → root directory `store/waitlist` → framework Next.js → add env vars → deploy. Set `NEXT_PUBLIC_SITE_URL` to the final domain so canonical, OG and sitemap URLs are right.

## Screenshots
`docs/phone.jpg` (first screen at 390 px) and `docs/phone-full.jpg` (whole page), both in dark mode.
