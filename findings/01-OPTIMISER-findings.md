# 01 · OPTIMISER agent: findings

> Agent: concept optimiser · Ran: 2026-12-04 · Status: ✅ complete (4 rounds; every concept stopped after 2 rounds with no gain)
> Brief: compare every concept of the sleep store with successful UK competitors, improve it, re-score, repeat.
> ⚠️ **These are heuristic scores (/70 on a fixed rubric) from public competitor pages, NOT A/B-test results.** Real tests need traffic (L-001); 5 are drafted for launch.
> Detail files: `stores/sleep/optimization/` (RUBRIC, ROUNDS, SCOREBOARD). Proposed rows: `handover/notes/optimizer.md`.

## 1. Headline
- **Real silk is cheaper in the UK than we assumed.** Quince UK sells a 22 momme case for £30 and a case + mask + 2 scrunchies set for £50. M&S sells a case for £30, Costco a set for £39.99, Dunelm a set for £45 (search results, checked 2026-12-04).
- **So "£59 vs £119–£192" overstated our value.** We now win on gift-readiness, UK stock, every number on the label, and the dice roll, not on price.
- **Cutting the set to £49 was rejected.** It leaves about £17.60 profit per order after the roll cost, below the £20 floor.

## 2. Scoreboard (start → now, /70)
| Concept | Start | Now | Best competitor | Gap now |
|---|---|---|---|---|
| Positioning: "The silk sleep set, with every number on the label" | 41 | **51** | Quince 49 | ahead 2 |
| Brand name (scored only): Evenfall 50 · Duskwell 48 · Stillmoor 48 | 48 | 50 | Drowsy 56 | **behind 6** |
| Hero + range (2 colours × 2 sizes at launch, Pillowcase Pair) | 45 | 50 | Quince/Slip 48 | ahead 2 |
| Pricing (set £59 kept; free delivery over £35) | 48 | 53 | M&S 50 | ahead 3 |
| Offer ("every order has a 1 in 6 chance of being free" + public roll log) | 46 | 52 | 15% first-order code 49 | ahead 3 |
| Bundles/tiers (set, two sets £110, pair £69, second case £29) | 49 | 53 | Soak & Sleep 52 | ahead 1 |
| Homepage | 46 | **55** | Reformed 53 | ahead 2 |
| Product page | 49 | **56** | Reformed 54 | ahead 2 |
| Trust/proof | 45 | 51 | Drowsy 50 | ahead 1 (on paper only) |
| Delivery/returns | 47 | 53 (51 without the proposed change) | John Lewis 52 | level |
| Ad angles ("Check the label", "The roll") | 43 | 53 | Quince 49 | ahead 4 |
| Email capture (2-minute silk checklist) | 41 | 53 (50 without the free scrunchie) | Reformed 52 | level |
| SEO angles (momme/grade/certificate guide + 6 supporting pages) | 41 | 53 | John Lewis 53 | level |

## 3. Top 5 improvements
1. **SEO 41 → 53:** a momme/grade/certificate buying guide with 6 supporting pages, tests on our own samples, expert quotes pitched to journalists.
2. **Email capture 41 → 53:** a 2-minute silk checklist + launch email.
3. **Ad angles 43 → 53:** lead with "Check the label" and "The roll". Retired "same silk, £90 less" and all skin claims. Gift ads moved to Valentine's Day and Mothering Sunday.
4. **Positioning 41 → 51:** "The silk sleep set, with every number on the label", origin stated openly.
5. **Homepage 46 → 55 and product page 49 → 56:** odds in the announcement bar and hero, price on the hero button, a fair 4-tier comparison, "what the extra pays for", size guide, gift option, full roll terms by the button.

## 4. Changes made to the repo
- **Prototype updated and republished:** https://claude.ai/artifact/FQsDQ8VF6RFLdC26YHykm5. Checked on desktop and phone; it still shows 14-day returns (your decision).
- `stores/sleep/angles.md`: new lead angles; unprovable hooks retired.
- `stores/sleep/products.md`: new "Optimisation changes" table (proposed prices and their profit maths).
- **Shown in the prototype but NOT approved yet:**
  - free delivery threshold £35 (was £50)
  - Pillowcase Pair £69
  - "add a second pillowcase £29"
  - 2 launch colours (Champagne, Midnight)

## 5. For you to approve (none of these are live decisions yet)
| Proposal | Changes | Effect on profit |
|---|---|---|
| Matching scrunchie inside the £59 set | D-010 | ≈ −£0.70/set |
| 30 days for unopened items + one free size swap | D-018 (you chose 14 days) | Small; mostly swaps |
| Free scrunchie on first order for email subscribers | New | ≈ −£0.70/order |
| 12-month seam & zip promise | New | Warranty risk |
| Public weekly roll log | New | None; builds trust |
| Free delivery £50 → £35; Pillowcase Pair £69; second case £29; 2 launch colours | Pricing/range | Pair ≈ £28.90 after roll cost; add-on ≈ £11.60 |
| Brand name | Open | Needed by mid week 2 |
The notes file also has 4 proposed learnings and 5 real A/B tests (EXP-A to EXP-E) ready for launch.

## 6. Biggest remaining gaps (paper changes can't fix these)
1. **Reviews and press:** we have 0. Drowsy shows 716 reviews on one mask plus Vogue/Glamour logos; Quince has about 6,568. Only real orders and honest seeding close this.
2. **Value against Quince:** answered with gift-readiness, UK stock and the roll, not price.
3. **Brand name:** every week without it costs SEO and handles.
4. **Evidence:** how long competitor ads have been running is unknown (Ad Library blocked). Do the browser checks before any paid test.

## 7. Caveats
- Blocked: quince.com, lilysilk.com, slip.com, simbasleep.com, uk.huel.com, facebook.com (Ad Library). Only drowsysleepco.com could be read directly; the rest came from search results.
