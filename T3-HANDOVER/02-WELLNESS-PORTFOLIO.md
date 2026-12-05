# 02 · WELLNESS PORTFOLIO: a few stores, one niche

> Owner direction (2026-12-05): "focus on doing a few stores that target the same niche of wellness, health, fitness, longevity."
> Logged as **D-020 (Accepted)**. The store line-up below is **D-021 (Proposed)**, built from `research/store-ideas/` (scored 2026-12-04). Confirm it with the owner.

## 1. Why one niche beats unrelated stores
| Benefit | How it pays off |
|---|---|
| One customer, several needs | The same 25–45 UK wellness buyer sleeps, trains and has a daily ritual, so we can cross-sell between our own brands |
| One content engine | Wellness creators, SEO topics and email audiences overlap; one batch of content feeds several stores |
| One supplier and ops base | Shared packaging, 3PL, review engine, email flows, compliance checklist |
| A sharper data product | "UK wellness DTC benchmarks" (conversion, AOV, offers, angles by sub-niche) is more valuable to buyers than mixed-niche data |
| One Medusa backend | Each store = a sales channel + its own storefront and brand |

## 2. The line-up (proposed, D-021)
| # | Store (working) | Pillar | Hero products | Model | Score* | When |
|---|---|---|---|---|---|---|
| 1 | **Sleep** ("Evenfall") | Rest & recovery | Silk Sleep Set £59, pillowcase, mask; **+ silk hair collection** (heatless curler, bonnet, scrunchies; proposed) | Own stock (small batch) + UK dropship + affiliate | 110 (hair 109) | **Building now** |
| 2 | **Studio** (fitness) | Movement | Pilates/barre grip socks, studio accessories (resistance bands, mats, bottles), later studio wear | Own stock (< £1k) + **B2B: studios buy in bulk** | 106 | 4–6 weeks after Sleep passes G1 |
| 3 | **Ritual** (daily wellness / longevity) | Daily habits | A consumable with a subscription, e.g. ceremonial matcha + whisk/accessory kit (modelled on PerfectTed/Reformed) | Own stock + **subscription** | 102 | After Studio passes G1 **and** food compliance is costed |
| — | **Longevity affiliate layer** | Longevity | Wearables, sleep trackers, red-light, recovery tech, testing kits | **Affiliate only** (guides + reviews on each store) | — | From Sleep launch (SEO content) |
| — | Apparel ("luxury quality") | — | — | **Parked.** Could come back later as studio/lounge wear inside Studio | — | Revisit at Studio G2 |
*Score /130 from `research/store-ideas/LONGLIST.md` (100-point product rubric + 30 extra), 2026-12-04. Ad longevity not yet verified.

## 3. Why these, and what we avoid
- **Avoid at launch:**
  - supplements and anything ingestible with "health" positioning (nutrition/health-claims law, food registration, lab testing)
  - medical devices (MHRA)
  - mains-electric gadgets (UKCA, returns, warranties)
  - anything sold on a "longevity" or "anti-ageing" outcome claim

  Sell these **through affiliates** until the business can afford compliance.
- **Ritual store caveat:** matcha is food. It needs food business registration with the local council (at least 28 days before trading), correct labelling, and contaminant/lab testing from the supplier. Only authorised health claims may be used, and none is planned. This is costed before the store is approved.
- **Studio caveat:** no specialist UK grip-sock brand's revenue is verified yet; demand is proven at category level (M&S and Sweaty Betty own-label, search growth). Gate: ≥ 2 UK grip-sock advertisers with ads live 30+ days in the Meta Ad Library, and ≥ 2 studios placing paid orders.

## 4. Gates (from `knowledge/00-strategy` §3; one store at a time)
1. Sleep must pass **G1** (organic signal) before Studio starts. At 20 h/week, a second brand halves content output.
2. Each new store reuses everything built for Sleep (backend, review engine, emails, data schema, compliance checklist). Target: a new store live in ≤ 2 weeks of build time.
3. No paid ads for any store before its own G1. No stock beyond samples before G2 (Sleep's one 50-set batch is the agreed exception, D-010).

## 5. Shared brand architecture
- Separate consumer brands, one company (Quiet Space Ltd), one backend, one customer database.
- **Privacy:** the privacy notice must say that Quiet Space Ltd runs several brands and how data is shared between them. Marketing a second brand to a customer needs consent covering it (PECR).
- Cross-sell only where it is genuinely useful (e.g. a Sleep buyer gets the Studio launch email only if they opted in to group news).
- Data product: only aggregated, anonymised benchmarks, with at least 10 records per figure (`knowledge/08-analytics-dashboards` §4b).

## 6. What the build must support from day 1 (so stores 2 and 3 are cheap)
- Medusa **sales channels** per brand; product types/tags shared across brands.
- Storefront as a **theme-able** Next.js app: brand tokens (name, colours, fonts, logo) in one config per store.
- **Subscriptions-ready data model** (Ritual needs it later; don't build the feature yet).
- **B2B price lists** (Studio sells to studios).
- Analytics schema with a `store_id` and `pillar` on every row.
