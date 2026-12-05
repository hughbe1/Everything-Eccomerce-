# 06 — Paid Ads (Meta & TikTok) and Ad Automation

> Load when: planning/launching/judging paid tests, building ad automation.
> Prerequisite: product has passed G1 (`00-strategy`). Last reviewed: 2026-12-02

## 1. Accounts & tracking (set up once, before any spend)
- Meta Business Manager (Business portfolio) + ad account + Page + Instagram; verify domain; Pixel + **Conversions API** (Shopify's Facebook & Instagram channel does this).
- TikTok Business Center + ads account + Pixel + **Events API** (Shopify TikTok channel).
- **Sales channels (D-028, 2026-12-05):** own store (Stripe + PayPal) + Meta (Facebook/Instagram Shop: in the UK it sends buyers to our checkout; Meta has wound down on-platform checkout, re-verify in Commerce Manager) + **TikTok Shop** (sells inside TikTok; needs Quiet Space Ltd registered, a business bank account and UK stock/returns; verify in Seller Center). Catalogue comes from Medusa; TikTok Shop orders must flow back into Medusa so our data stays complete.
- Shopify-specific notes above are historical (platform is Medusa, D-014): Pixel + Conversions API and TikTok Pixel + Events API are sent from our storefront/backend, only after consent.
- UTM convention: `utm_source={platform}&utm_medium=paid&utm_campaign={store}_{product}_{EXP-###}&utm_content={creative_id}`
- Creative naming: `{store}-{product}-{angle}-{hook#}-{format}-{v#}` e.g. `sleep-coolpillow-heat-h3-ugc-v1`.

## 2. Micro-test structure (G2) — simple on purpose
- **Meta:** 1 campaign (Sales objective, Advantage+ / automated setup — Meta is deprecating legacy campaign APIs in favour of Advantage+ structure, 2026), broad targeting, 1 ad set, 3–6 creatives (≥ 2 angles). Budget $30–60/day.
- **TikTok:** 1 campaign, broad, 3–6 creatives native-looking (organic winners first). Similar budget.
- Run 4–7 days without touching (learning phase). Don't judge before ~$100 spend per creative group.

## 3. Read-outs & kill rules (fill numbers from unit economics)
| Metric | Kill/rotate signal (starting points — tune) | What it tells you |
|---|---|---|
| Hook rate (3-s views ÷ impressions) | < 20% | Hook is weak → new first 3 seconds |
| CTR (link) | < 0.8% Meta / < 0.5% TikTok | Angle/creative not compelling |
| CPC | Rising + low CTR | Creative fatigue |
| Add-to-cart rate (ATC ÷ sessions) | < 4% | Product page or price problem |
| Checkout → purchase | < 40% | Shipping cost/trust/checkout friction |
| CPA | > break-even CPA after ~2× CPA spend with 0 sales | Kill the ad set |
Winners: scale budget +20–30% every 3–4 days; duplicate winning angle into new hooks; never edit a winning ad.

## 4. Automation plan
| Level | What | Tools |
|---|---|---|
| 1 (manual + Claude) | Claude writes copy/hooks, names, UTMs; you upload in Ads Manager | Claude |
| 2 (reporting) | Daily pull of ad metrics → dashboard + Claude daily digest ("kill X, scale Y") | Meta Marketing API / TikTok Marketing API via n8n or a Claude MCP connector; or Windsor/Supermetrics-style connector |
| 3 (creation) | Approved creatives auto-uploaded as paused ads via Marketing API (`/adcreatives`, `/ads`); you un-pause | Meta developer app + system user token; TikTok developer app |
| 4 (rules) | Automatic kill/scale rules (platform automated rules first, custom later) | Meta automated rules / scripts |
Never let automation spend money without a hard daily cap and human approval of new creatives.

## 5. Proven playbook (append wins here)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
