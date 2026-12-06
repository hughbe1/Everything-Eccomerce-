# Learnings Ledger — what worked, what didn't

> The business's memory. Claude greps this before recommending anything.
> Search tips: `grep "stage:creative" learnings/LEARNINGS.md`, `grep "store:sleep"`, `grep "✅"`.

## Format (one row per learning, newest at bottom)
- **ID:** L-### (never reused)
- **Tags:** `store:<sleep|apparel|all>` `stage:<product|sourcing|store|chatbot|creative|paid-ads|experiment|analytics|retention|legal|tools>`
- **Outcome:** ✅ Win (proven, ≥95% confidence or repeated) · 🟨 Directional (retest) · ❌ Loss · ⚠️ Gotcha (process/compliance lesson)
- **Learning:** one sentence, specific, with the number. Bad: "UGC works". Good: "AI-presenter UGC with 'hot sleeper' hook beat static images on CTR 1.9% vs 0.9% ($420 spend)".
- **Evidence:** EXP-### link or data source.
- **Applies when / doesn't apply when:** the conditions, so we don't over-generalise.

| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-001 | 2026-12-02 | `store:all` `stage:experiment` | ⚠️ Gotcha | Site A/B tests at 2% CVR need ~21k visitors/variant to detect a 20% lift → test ads/products/offers first, pages only at ≥1k sessions/day | Sample-size calc, `knowledge/07-experimentation` | Any low-traffic store |
| L-002 | 2026-12-02 | `store:all` `stage:legal` | ⚠️ Gotcha | AI avatars may present/explain products but must never pose as real customers; realistic AI people must carry platform AI labels | TikTok/Meta AI labelling policies; FTC 2024 fake-review rule | All AI creative |
| L-003 | 2026-12-02 | `store:all` `stage:tools` | ⚠️ Gotcha | Claude Pro/Max subscriptions don't cover a customer-facing website chatbot — that runs on pay-per-token Claude API | Anthropic plan docs | Chatbot & unattended automations |
| L-004 | 2026-12-02 | `store:all` `stage:legal` | ⚠️ Gotcha | UK DMCC Act (in force Apr 2025) bans fake/undisclosed-incentive reviews and drip pricing; the CMA fines directly (up to 10% turnover) and opened review investigations in 2026 → show total price incl. shipping early, real reviews only | CMA blog Apr 2026; Which? | All UK stores |
| L-005 | 2026-12-02 | `store:sleep` `stage:legal` | ⚠️ Gotcha | Pillows are in scope of UK furniture fire-safety regs → need supplier test evidence before listing; weighted blankets unclear, so check with Trading Standards | gov.uk FFFSR guidance; council leaflets | Any filled bedding product |
| L-006 | 2026-12-02 | `store:sleep` `stage:product` | 🟨 Directional | UK silk buyers punish hidden China shipping: two silk sellers sit at Trustpilot 2.5 with complaints about China shipping while presenting as UK, while brands that state specs and certificates score 4–4.5 → state ship-from, momme, grade and cert number openly | Trustpilot pages (mommesilk.com, silkpillowcase.co.uk vs thisissilk.com, thesilkcollection.co.uk), 2026-12-02 | Any premium product sourced overseas |
| L-007 | 2026-12-02 | `store:all` `stage:tools` | ⚠️ Gotcha | The cloud session's network blocks competitor store sites (products.json, Ad Library) → do competitor catalogue and ad checks in a browser (or Claude in Chrome), or allow the hosts in environment settings | Failed fetches 2026-12-02 | Competitor research |
| L-008 | 2026-12-02 | `store:all` `stage:store` | ⚠️ Gotcha | Prototypes built with CSS-gradient "product" placeholders and a generic dark-luxury serif look were judged "obviously vibe coded" by the owner → use real or clearly-labelled AI mock-up photography and one restrained, proven design system | Owner feedback on prototype v1 | Any mock-up or store design |
| L-009 | 2026-12-02 | `store:all` `stage:tools` | ⚠️ Gotcha | Figma AI image generation returns download links on www.figma.com, which this cloud environment blocked until the host was allowed; local Playwright checks of artifact pages need a viewport meta added, or phone shots render at 980px | Session 2026-12-02 | Making mock-ups in cloud sessions |
| L-010 | 2026-12-06 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa 2.23.2 needs React 19 (`react-dom ^19.3.1`) but the official starter pins React 18, so `npm install` fails until React and its types are bumped | npm ERESOLVE, A1 2026-12-05 | Starting or upgrading any Medusa backend |
| L-011 | 2026-12-06 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa's Store API drops variant option titles when asked field by field; request `*variants.options` (and `*options`) | A1 integration test, 2026-12-05 | Storefronts and feeds reading colour/size |
| L-012 | 2026-12-06 | `store:all` `stage:legal` | ⚠️ Gotcha | Short promotion text (bars, blurbs) tends to drop the end date, payment method and terms link that CAP 8.17 requires; keep one paste-ready significant-terms block and reuse it | A7 mismatch review, 2026-12-05 | Any page, ad or email mentioning a promotion |
| L-013 | 2026-12-06 | `store:all` `stage:seo` | ⚠️ Gotcha | The biggest wellness search queries (hair loss, acne, anti-ageing, insomnia) are health-claim traps; target spec, care and gift queries and list the traps in the keyword map | content/seo/keyword-map.md §4 | Keyword research for any wellness store |
| L-014 | 2026-12-06 | `store:all` `stage:legal` | ⚠️ Gotcha | Consumer Contracts Regs: "unused only" can't block a change-of-mind return; we can only deduct for diminished value | content/policies/returns.md legal note | Every store's returns policy |
| L-015 | 2026-12-06 | `store:all` `stage:tools` | ⚠️ Gotcha | Running 6+ agent chats at once hit the account's 5-hour usage limit mid-task; agents should commit in small steps so a pause loses nothing | A6 run stopped 2026-12-05 22:59 | Multi-agent builds |
| L-016 | 2026-12-06 | `store:all` `stage:tools` | ⚠️ Gotcha | With OrbStack installed from the command line, `docker compose` (plugin) isn't linked; `docker-compose` works. Scripts should try both | A1, 2026-12-05 | Local Docker on the owner's Mac |
| L-017 | 2026-12-06 | `store:sleep` `stage:product` | 🟨 Directional | Not being VAT-registered makes 20% import VAT a real cost: the £59 set's landed cost rose from ≈ £16 to ≈ £21–27 → always cost imports with VAT until registered | A8 research, 2026-12-05 (supplier quotes unverified) | Pricing any imported product |
