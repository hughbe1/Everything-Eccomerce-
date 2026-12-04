# Optimiser notes: sleep store (2026-12-04)

> From the benchmark-and-improve loop in `stores/sleep/optimization/` (4 rounds, 13 concepts). Scores are **heuristic, not A/B tests**.
> Nothing below is final. The main session or owner copies accepted rows into `decisions/DECISIONS.md` / `learnings/LEARNINGS.md`.

## 1. Proposed DECISIONS rows
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-04 | Add one matching silk scrunchie inside the Silk Sleep Set (still £59) | Quince UK's £50 set includes a case, mask and 2 scrunchies (search, checked 2026-12-04); ≈ +£0.70 landed keeps contribution ≈ £34.4 | Keep set as is; drop price to £49 (fails £20 margin guard-rail) | First 100 orders / EXP-B below | **Proposed: owner to approve** (changes D-010) |
| D-0xx | 2026-12-04 | Returns: 30 days for **unopened** items; 14 days for opened/unused stays the rule; one free Standard↔King swap | John Lewis, Drowsy (60 days free returns, drowsysleepco.com, checked 2026-12-04) and Free People (30 days) beat our 14 days; unopened silk resells, so cost is low | Keep 14 days (D-018); 30-night trial | Return rate > 8% or 3 months | **Proposed: owner to approve** (changes D-018) |
| D-0xx | 2026-12-04 | First-order gift for email subscribers: a free silk scrunchie (not a % discount) | Reformed-style free item (`competitors/reformed.md`); a gift doesn't stack a discount on the dice roll; ≈ £0.70 cost | 10% / 15% code (Cult Beauty FIRST15; stacks with the roll to ≈ 27% of price) | 500 subscribers / EXP-D | **Proposed: owner to approve** (new incentive next to D-015) |
| D-0xx | 2026-12-04 | 12-month seam & zip promise: if a seam or zip fails in normal use, we replace it | Dorma at Dunelm shows a 2-year guarantee (search, checked 2026-12-04); cheap trust when we have no reviews | No promise; 2 years | Claims > 2% of orders | **Proposed: owner to approve** (new commitment) |
| D-0xx | 2026-12-04 | Publish a weekly "roll log" (orders rolled, sixes, refunds paid) | Makes the D-015 offer believable and auditable; same data as the §2b weekly check | Keep private | Any dispute or ASA query | **Proposed: owner to approve** |
| D-0xx | 2026-12-04 | Pricing additions: free UK delivery over £35 (was £50), Pillowcase Pair £69, add-on second pillowcase £29, 2 launch colours | Every silk piece ships free (Quince free delivery; John Lewis £50); pair is the proven entry bundle (Soak & Sleep ~£45); 4 SKUs fit a 50-set batch | Keep £50 threshold; 4 colours | First 100 orders | **Proposed: owner to approve** (applied in prototype only) |

## 2. Proposed LEARNINGS rows
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-04 | `store:sleep` `stage:product` | 🟨 Directional | UK real-silk prices have a £30–£50 value tier (Quince 22 momme case £30, set £50; M&S case £30; Costco set £39.99; Dunelm set £45), so "£59 vs £119–£192 luxury" overstates our value; compete on gift-readiness, UK stock, stated specs and the roll | `stores/sleep/optimization/ROUNDS.md` S1–S8 | Any silk pricing or "no markup" claim |
| L-0xx | 2026-12-04 | `store:sleep` `stage:legal` | ⚠️ Gotcha | A comparison table that shows only luxury and polyester columns while a £30–£50 real-silk tier exists risks being a selective comparison; include every tier a shopper would find | Optimisation round 1, concept 7 | Any comparison table or ad |
| L-0xx | 2026-12-04 | `store:all` `stage:legal` | ⚠️ Gotcha | "One in six orders is on us" reads as a fixed share; say "every order has a 1 in 6 chance of being free" and spell out what is refunded | Concept 5, `knowledge/10-legal-ops` §2b | Any prize-promotion copy |
| L-0xx | 2026-12-04 | `store:all` `stage:tools` | ⚠️ Gotcha | Besides competitor stores, quince.com, lilysilk.com, slip.com, simbasleep.com, uk.huel.com and facebook.com (Ad Library) are blocked here; drowsysleepco.com is reachable | Fetch attempts 2026-12-04 | Competitor research in cloud sessions |

## 3. Proposed real A/B tests (run once traffic exists; ads/offers first per L-001)

### EXP-A: Lead ad hook "Check the label" vs "The roll" vs "Gift"
| Field | Value |
|---|---|
| Store | sleep |
| Funnel stage | creative |
| Channel | Meta + TikTok (organic first, then paid under D-003/D-008) |
| Owner | |
| Status | 🟦 Planned |
| Start → stop date | First 2 weeks after launch → fixed before start |
| Budget / sample size | £150 per hook (£450) or 10k impressions per hook |
| ICE score | 8 × 6 × 8 ÷ 10 = 38.4 |
**Hypothesis:** If we lead with A6 "Check the label" instead of A2 "Gift", cost per add-to-cart falls ~20%, because spec honesty is our main differentiator against £30–£50 value silk (ROUNDS concept 11).
| Variant | Description | Asset links |
|---|---|---|
| A (control) | A2 gift unboxing (S3 script) | |
| B | A6-H1 "Three numbers to find before you buy a silk pillowcase" | |
| C | A7-H1 roll log (only once real numbers exist) | |
**Primary metric:** cost per add-to-cart. **Secondary:** CTR, hook rate (3 s views), CPA.
**Results / Decision & learning:** to fill.

### EXP-B: Set contents: £59 set vs £59 set + matching scrunchie
| Field | Value |
|---|---|
| Store | sleep |
| Funnel stage | pricing |
| Channel | Meta (two ad sets, each to its own landing variant) |
| Owner | |
| Status | 🟦 Planned (needs D-0xx scrunchie approval) |
| Start → stop date | After 100 orders → fixed before start |
| Budget / sample size | £300 per variant |
| ICE score | 6 × 5 × 7 ÷ 10 = 21 |
**Hypothesis:** If the set includes a matching scrunchie at the same £59, conversion rate rises ~15%, because the main value rival's £50 set includes scrunchies (ROUNDS S1).
| Variant | Description | Asset links |
|---|---|---|
| A (control) | Set: case + mask + pouch + box | |
| B | Same + matching scrunchie, same price | |
**Primary metric:** purchase CVR from ad click. **Secondary:** AOV, contribution per visitor after roll cost.
**Results / Decision & learning:** to fill.

### EXP-C: Offer: dice roll vs no offer (D-015 review test)
| Field | Value |
|---|---|
| Store | sleep |
| Funnel stage | pricing |
| Channel | Meta (ads mention / don't mention the roll; the roll itself applies to every order) |
| Owner | |
| Status | 🟦 Planned |
| Start → stop date | After 200 orders (D-015 revisit) |
| Budget / sample size | £400 per variant |
| ICE score | 9 × 5 × 6 ÷ 10 = 27 |
**Hypothesis:** If ads lead with "1 in 6 chance your order is free", CPA falls by more than the 16.7% the roll costs, because the offer is unique among benchmarks (ROUNDS concept 5).
| Variant | Description | Asset links |
|---|---|---|
| A (control) | Ad without the roll (roll still runs for everyone: no price difference, no unfair treatment) | |
| B | Ad leading with the roll, odds and terms link | |
**Primary metric:** CPA. **Secondary:** CTR, contribution per order after refunds.
**Results / Decision & learning:** to fill.

### EXP-D: Email capture: checklist vs checklist + first-order scrunchie
| Field | Value |
|---|---|
| Store | sleep |
| Funnel stage | email |
| Channel | Waitlist / site sign-up form |
| Owner | |
| Status | 🟦 Planned (needs D-0xx approval) |
| Start → stop date | Fixed before start; 2 weeks minimum |
| Budget / sample size | 1,000 visitors per variant |
| ICE score | 7 × 6 × 8 ÷ 10 = 33.6 |
**Hypothesis:** If sign-up promises a free scrunchie with the first order on top of the checklist, sign-up rate rises from ~3% to ~5%, because benchmarks all give a first-order incentive (ROUNDS concept 12).
| Variant | Description | Asset links |
|---|---|---|
| A (control) | 2-minute silk checklist + launch email | |
| B | Same + free scrunchie with first order | |
**Primary metric:** sign-up rate. **Secondary:** first-order rate within 30 days.
**Results / Decision & learning:** to fill.

### EXP-E: Organic hook format: real-hands friction demo vs unbox + roll
| Field | Value |
|---|---|
| Store | sleep |
| Funnel stage | creative |
| Channel | TikTok + Instagram Reels (organic, free) |
| Owner | |
| Status | 🟦 Planned |
| Start → stop date | 3 posts per format over 2 weeks |
| Budget / sample size | £0; 6 posts |
| ICE score | 6 × 5 × 9 ÷ 10 = 27 |
**Hypothesis:** If we post "unbox + roll" videos, average 3-second view rate beats the friction demo by 20%, because the roll adds suspense (ROUNDS concept 11 R2).
| Variant | Description | Asset links |
|---|---|---|
| A (control) | S2 friction demo (real hands) | |
| B | Unbox + real roll (consented, odds on screen) | |
**Primary metric:** 3-second view rate. **Secondary:** shares, profile clicks.
**Results / Decision & learning:** to fill.

## 4. Owner to-dos surfaced by the loop
- Pick the brand name by mid week 2 (scores: Evenfall 50, Duskwell 48, Stillmoor 48 of 70; Drowsy benchmark 56). Run the 5-minute checks in `brand.md` §1 on the top 3.
- 15 minutes in a browser: Meta Ad Library (UK) for Quince, Slip, Drowsy, M&S silk: note ads live 30+/60+ days (blocked here).
- Get the dice-roll terms and the "everyday prices, no sales" wording reviewed with the §2b legal check.
