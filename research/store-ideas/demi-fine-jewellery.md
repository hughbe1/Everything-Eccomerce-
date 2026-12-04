# Idea #4: Demi-fine personalised jewellery (score 100/130)

> Researched 2026-12-04. Rubric 81/100 + extras 19/30 (see `LONGLIST.md`).
> **Strongest revenue proof on the list** (three UK brands at £30m+), but also the **hardest moat**: TV ads, celebrity partners,
> physical stores and very high creative volume. Margins are excellent; hallmarking rules add real compliance work.
> Prices marked "browser check" come from general knowledge and must be verified on the sites (blocked here, L-007).

## 1. Evidence (checked 2026-12-04)
| Brand | Revenue signal | Source | Confidence |
|---|---|---|---|
| Astrid & Miyu (London) | £34m revenue, £4m EBITDA, 166 staff; 2023 £34m, projecting ~50% growth in 2025; fine jewellery 20% of range; stores in Selfridges, Bicester Village, NYC | glossy.co; jewelleryfocus.co.uk top-30 report 2025; retailtimes.co.uk | Med–high (filed-based) |
| Abbott Lyon (Manchester) | ~£47.7m (year unclear); +30–40% Black Friday–Dec 2025; Shop Pay Installments → +25% AOV and −25% returns; TikTok VBO: ROAS +31%, AOV +13%, CPA −20% | corpsignals.uk ("non-official"); shopify.com case study; ads.tiktok.com case study | Low (revenue); medium (platform case studies, self-reported) |
| Missoma (London) | £33m in 2021, +74%; modelled ~US$28m 2025 (likely understated) | yahoo.com Hordern profile; ecdb.com | Medium (2021); low (2025) |

## 2. Teardowns (template: `knowledge/11-competitor-research` §4)

### 2a. Abbott Lyon (closest to what we could model)
| Field | Finding |
|---|---|
| Positioning | Personalised, giftable, affordable (initials, birthstones, names, watches) |
| Prices | Roughly £30–£90 (browser check) |
| Offer stack | BNPL (Shop Pay Installments), gifting bundles, Black Friday events (browser check free-shipping threshold, engraving fee) |
| Ad angles | TikTok native-style trend content, Spark Ads boosting organic posts, value-based bidding; "always-on" (TikTok case study). Meta Ad Library: browser check 30+-day ads |
| Channels | DTC + TV + influencer "moments"; shifting focus from new to repeat customers (Shopify case study) |
| Model / do better | Model: personalisation as the reason to buy direct, BNPL, always-on creator ads. Better: honest metal specs (vermeil vs plated, micron thickness), faster UK engraving |

### 2b. Astrid & Miyu
| Field | Finding |
|---|---|
| Positioning | Experiential retail, piercing studios, "stack" styling |
| Prices | Roughly £40–£200, fine jewellery above (browser check) |
| Channels | DTC + own stores + Selfridges concessions + US expansion (10% of sales, target 50%) |
| Moat | Physical piercing studios: **not modellable** for us |
| Model | "Build your stack" bundles and ear-party content |

### 2c. Missoma
| Field | Finding |
|---|---|
| Positioning | Pioneered demi-fine (18ct gold vermeil); celebrity/editorial collaborations |
| Channels | DTC, flagship stores (Marylebone, Carnaby, Leeds), wholesale |
| Moat | Collabs and editorial heritage: hard to model |
| Model | Seasonal collection drops twice a year + gifting edits |

## 3. Product ladder (proposed, if pursued)
| SKU | Price | Est. landed | Notes |
|---|---|---|---|
| Initial necklace (gold-plated sterling silver, under 7.78 g) | £39 | £6–9 | Hero; under hallmark threshold, verify weight |
| Birthstone stacking ring | £29 | £4–6 | Ring sizes = returns |
| Huggie earrings | £25 | £3–5 | One size |
| Personalised gift box set | £79 | £15–20 | Gifting tier |
Costs are unverified estimates: quote from UK-based engraving suppliers vs overseas.

## 4. Gap analysis
| Area | What the leaders have that drives revenue | What we have today | Gap | How we close it | Cost/time | Priority |
|---|---|---|---|---|---|---|
| Product / hero SKU | Personalised hero (initial/name necklace) | Nothing | Total | One hero, 26 initials | £300–500 stock, 4 h | P1 |
| Price architecture | £25 → £90 → sets | — | — | Ladder in §3 | 1 h | P1 |
| Offer engine | BNPL, gifting events | Klarna via Stripe (D-016), dice roll | Small | Turn Klarna on; gift-message option | 1 h | P2 |
| Subscription / repeat | Stacking, collections, gifting occasions | None | Medium | Birthday/anniversary reminder emails | 2 h | P2 |
| Social proof volume | 10k+ reviews, celebrities | Zero | **Huge** | Real reviews only; gifting creators | £500, 6 h | P1 |
| Creative / UGC | Always-on TikTok, TV | Zero | **Huge** | 5 videos/week minimum: "stack with me", engraving reveal | 5 h/week | P1 |
| Paid media | Value-based bidding, TV | None | **Huge** | Not before G1; even then £300 tests are small vs leaders | £300+ | P3 |
| SEO / content | Brand search dominates | Owner SEO skills | Medium | Gift guides ("personalised gifts for her UK") | 5 h | P2 |
| Email / SMS | Repeat-focused flows | None | Large | Occasion calendar flows | 3 h | P2 |
| Retail / wholesale | Stores, concessions, piercing studios | None | **Can't match early** | DTC only | — | P3 |
| Brand / design | Strong editorial brands | None | Large | New brand + photography (on-body shots needed) | £300–600, 8 h | P2 |
| Fulfilment | Fast engraving | None | Medium | UK engraving partner, 48 h | 3 h | P2 |
| Data / analytics | Shopify-level | Own Postgres | Ahead | Occasion dates = rich, repeatable data | 1 h | P3 |

## 5. Compliance (UK)
- **Hallmarking Act 1973:** an item described as silver over 7.78 g, gold over 1 g, platinum over 0.5 g or palladium over 1 g must carry a UK hallmark. Plated items must be described as "plated" (never "gold"). Re-verify thresholds with an Assay Office.
- UK REACH limits on nickel release, lead and cadmium: get supplier test reports.
- GPSR traceability. Personalised items are exempt from the 14-day cancellation right (made to the customer's spec): state this before purchase.

## 6. 30-day "model it" plan (~5 h/week)
| Week | Tasks | Hours |
|---|---|---|
| 1 | Browser checks: Abbott Lyon best-sellers, Ad Library angles live 30+ days · Assay Office call on thresholds · 3 supplier quotes | 5 |
| 2 | Samples (plating thickness, tarnish test, weight) · Engraving partner quote · Brand name check | 5 |
| 3 | Waitlist storefront · 8 videos ("tarnish test after 30 showers", engraving reveal) | 6 |
| 4 | Gift-guide SEO page · Decide G1 | 4 |

## 7. Validation gate
G1 + tarnish test passed on samples (30 days' wear) + break-even CPA ≥ £18 at a £39 hero. Kill if the UK Ad Library shows > 20 advertisers on "initial necklace" with 60+-day ads and our organic posts don't reach 3× median: we'd be out-spent.
