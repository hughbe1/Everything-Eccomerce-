# Handover note: A8 inspiration research (2026-12-05)

> Branch `agent/research`. Files: `research/inspiration/` (README, competitors, tiktok-shop, suppliers), `stores/sleep/competitors/{quince,drowsy,kitsch,blissy,slip}.md`. No other files edited.

## 1. What I did
- Scored 11 sleep/silk/wellness brands on the three D-029 tests, using Trustpilot, Reviews.io and on-site or retailer ratings, plus Meta ad counts from admanage.ai (a third-party mirror of the Meta Ad Library) and homepage fetches. Listed 9 more that fail on reviews.
- Wrote 5 teardowns (template from knowledge/11 §4) with "what we model / do better" taken from 1–3★ themes.
- Collected TikTok Shop sales signals from search snippets and analytics vendors, the hooks and offers creators use, and the UK TikTok Shop rules (fees, UK stock).
- Found 10 supplier candidates (China factories, Faire UK wholesale), re-scored 10 products with the knowledge/01 rubric, and costed them for our own store and TikTok Shop, with import VAT and duty.

## 2. Gaps (what I couldn't verify)
| Gap | Why | Fix |
|---|---|---|
| TikTok Shop UK sold counts | TikTok pages render with JavaScript or are geo-blocked; the fetch got a blank page or "not available in your region" | Owner check 1 |
| Meta Ad Library itself | Not reachable here (L-007). Counts come from admanage.ai (third party) | Owner check 2 |
| Product pages: Drowsy, Kitsch, SILKE, Blissy, Slip, Panda | HTTP 429 (rate-limited) | Owner check 4 |
| Quince UK 1–3★ themes | On-site reviews didn't load | Owner check 3 |
| Mask, bonnet and scrunchie factory prices | No factory listing found | RFQ (`suppliers.md` §5) |
| Duty rate for woven silk pillowcases | Only a knitted-bed-linen rate found (12%); used as a worst case | Owner check 6 |
| TikTok Shop UK fees (new-seller rate, £0.50 self-ship fee) | Sources conflict | Seller Center, once the company is registered |
| Inc. article on Mellow Sleep ($100M) | HTTP 403 | Headline only; treat as unverified |

## 3. Owner browser checks (each ≤ 45 min)
1. **TikTok Shop UK in the app (30 min):** search "silk pillowcase", "heatless curler", "silk bonnet", "sleep mask", "silk scrunchie". Sort by best-selling. Screenshot the top 5 for each: price, sold count, rating, seller, and ship-from (shown on the product page). Save the screenshots to `research/inspiration/evidence/` (or send them to A8 and I'll log them).
2. **Meta Ad Library (30 min):** country UK, active ads. Check Drowsy, Slip, SILKE London, Blissy, Quince, Kitsch. Note each brand's oldest active ad start date, number of active ads, and the 3 angles it repeats most. Compare with the admanage counts in `competitors.md`.
3. **Read 1–3★ reviews (30 min):** Quince UK silk pillowcase (on-site, filter low stars) and Drowsy on Trustpilot. Note the top 3 complaint themes for each.
4. **Phone walk-through (40 min):** on your phone, add one item to the basket at Drowsy, Quince UK and SILKE London, and go up to the payment page without paying. Count the taps. Note what is above the fold on the product page, and where delivery cost and returns are shown.
5. **Send the RFQ (30 min):** to Taihu Snow, Daranfang and Jiaxin (text in `suppliers.md` §5). This is FOUNDATION task F1-04.
6. **UK Trade Tariff (15 min):** trade-tariff.service.gov.uk. Search "silk pillowcase" (bed linen of other textile materials) and note the commodity code and the duty rate from China.

## 4. Proposed decisions (DECISIONS.md format; status Proposed)
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-05 | Request samples from **Suzhou Taihu Snow Silk, Daranfang Silk and Jiaxin Silk**. Each quotes case, mask, set, curler, bonnet, scrunchies, pouch and box, plus MOQ per colour and the OEKO-TEX certificate number | The best mix of low MOQ (4 colours, D-023), a ready-made set, and speed for 5 Jan (D-025) | The three suppliers in `products.md` (unnamed); Faire UK wholesale (prices too high) | Samples arrive / quotes in | Proposed |
| D-0xx | 2026-12-05 | **TikTok Shop range:** heatless curler set, contoured mask, Pillowcase Pair, Overnight Hair Set. List the £59 set on TikTok only if landed ≤ £21 or creator commission ≤ 10% | After the 9% commission + creator cut, the set earns £11–17 there against £13–23 for the Pair; the curler and mask are the proven TikTok formats | Same range everywhere | First 50 TikTok orders | Proposed |
| D-0xx | 2026-12-05 | Set **target price ≤ $19 FOB** for the Silk Sleep Set. Above that, either drop the dice for the set or re-price (owner's call) | At $23.50 FOB the set earns £14 after the dice: below the £20 guard-rail | Accept a thinner margin | Supplier quotes | Proposed |
| D-0xx | 2026-12-05 | Add **silk hair (curler, bonnet, scrunchies)** to the first sample order (confirms the "Silk hair collection" proposal in T3-HANDOVER/03 §2) | Highest-scoring products (90, 81, 77) and the best TikTok fit, from the same factories | Sleep-only first order | Samples | Proposed |
Also for the accountant (P0-06): while we're not VAT-registered, 20% import VAT is a cost (≈ +£3–4.50 per set). Does voluntary registration pay off?

## 5. Proposed learnings (LEARNINGS.md format)
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-05 | `store:all` `stage:sourcing` | ⚠️ Gotcha | When not VAT-registered, import VAT (20%) + duty (up to 12%, unverified for silk) raise landed cost by ~34% on the goods value: the silk set lands at £21–27, not the £16 estimate | `research/inspiration/suppliers.md` §4 | Any imported stock before VAT registration |
| L-0xx | 2026-12-05 | `store:all` `stage:tools` | ⚠️ Gotcha | TikTok Shop product pages don't load in this environment (JavaScript-rendered or geo-blocked), and admanage.ai mirrors Meta ad counts when the Ad Library is blocked → use the TikTok app for sold counts; treat mirrored ad counts as third-party | Fetch attempts 2026-12-05 | Competitor and TikTok research |
| L-0xx | 2026-12-05 | `store:sleep` `stage:product` | 🟨 Directional | The best-reviewed UK silk offers pair spec honesty (momme, certificate number, made-in) with long returns (Quince 4.8 / 9,015, 365 days), while the ad-heavy leaders use permanent "was" prices (Drowsy, Blissy, Panda) → our honest-price + spec block is a real differentiator | `research/inspiration/competitors.md` | Premium textile products |
| L-0xx | 2026-12-05 | `store:sleep` `stage:sourcing` | ⚠️ Gotcha | Many silk factories set MOQ per colour or style (50–100), so 4 colours × 2 sizes can mean 200–400 units → ask "MOQ per colour, using your stock colours?" | `suppliers.md` §1 | Multi-colour launches |

## 6. Round 2 (2026-12-06): what changed and new gaps
- Added `parity.md`, `be-more-like-them.md`, `benchmarks.md` and `unit-economics.md` (summary in the README, "Round 2").
- **"Us today"** comes from reading the branches of PRs #1–#4 and #6. A row marked P means built but not phone-tested, or planned. Re-mark the rows as features merge.
- **Gaps:**
  - No UK silk or bedding return-rate benchmark found (we use 5% with a 3–10% range).
  - The primary IRP Commerce, Littledata and Klaviyo reports were reached only via secondary pages (confidence med/low in `benchmarks.md`).
  - UK Meta and TikTok cost benchmarks are vendor pages with unclear methods.
  - Competitor checkout steps and wallets are unknown: owner check 4 covers it.
- **Proposed learning:** L-0xx · 2026-12-06 · `store:sleep` `stage:paid-ads` · ⚠️ Gotcha · With the dice and non-reclaimable import VAT, break-even ROAS is ~3.4 for the £88 set + add-on basket (mid quotes), against a typical first-purchase Meta ROAS of 1.0–1.5 for DTC brands. So paid tests should lead with the £24–29 silk products (break-even ~2.0), and the dice must lift CVR by ≥ 57% to pay for itself on paid traffic · `research/inspiration/unit-economics.md` · Any paid test before supplier prices are locked.
- **Proposed decision:** D-0xx · 2026-12-06 · The first paid micro-test (D-008, £300 cap) advertises the curler, mask or bonnet, not the £59 set, until the set's landed cost is ≤ £21 · Break-even ROAS ~2.0 vs 3.4 · Set-first (D-010 hero) · After the first test or when quotes arrive · Proposed.

## 7. Parity score calculation (copy of the script behind `research/inspiration/parity.md` §2, 2026-12-06)
Cells: Y = 1, P = 0.5, N = 0, ? = skipped. Update the rows, then run `python3 parity.py`.
```python
B=["Quince","Drowsy","Kitsch","Blissy","Slip","Panda","SILKE","Us"]
# id, weight, Quince, Drowsy, Kitsch, Blissy, Slip, Panda, SILKE, Us
R=[
("P1",2,"Y","?","N","P","?","?","?","Y"),
("P2",1,"Y","?","N","?","?","?","?","P"),
("P3",2,"Y","?","?","?","?","?","?","P"),
("P4",3,"Y","Y","Y","Y","Y","Y","Y","Y"),
("P5",2,"P","N","Y","Y","Y","N","Y","P"),
("P6",1,"Y","Y","Y","Y","Y","?","?","P"),
("O1",3,"Y","N","?","?","Y","Y","N","Y"),
("O2",3,"Y","Y","Y","Y","Y","Y","Y","Y"),
("O3",2,"Y","Y","?","?","?","Y","?","N"),
("O4",1,"N","?","?","?","Y","Y","Y","P"),
("O5",2,"N","Y","Y","?","Y","?","Y","Y"),
("O6",2,"Y","N","Y","Y","?","Y","?","Y"),
("T1",3,"Y","Y","Y","Y","Y","Y","N","N"),
("T2",2,"N","Y","Y","Y","?","Y","Y","N"),
("T4",3,"Y","N","Y","Y","N","?","Y","N"),
("T5",2,"N","Y","Y","Y","Y","?","Y","N"),
("T6",2,"Y","P","N","N","Y","?","P","Y"),
("U1",3,"Y","Y","?","N","Y","Y","Y","Y"),
("U2",2,"Y","?","?","?","?","?","?","Y"),
("U3",3,"Y","?","?","?","?","?","?","P"),
("U4",2,"?","?","?","?","?","?","?","P"),
("U6",2,"P","N","P","N","P","N","Y","Y"),
("M1",3,"Y","Y","Y","Y","Y","?","Y","N"),
("M2",2,"?","?","Y","Y","?","?","?","P"),
("M3",3,"P","N","Y","Y","Y","?","Y","N"),
("M5",3,"?","?","Y","?","Y","?","?","P"),
("M6",1,"Y","?","?","Y","?","?","Y","P"),
("R1",2,"?","?","?","?","?","?","?","N"),
("R2",2,"Y","Y","Y","Y","Y","?","Y","P"),
("R3",1,"N","Y","Y","Y","Y","?","Y","N"),
]
v={"Y":1,"P":0.5,"N":0}
print("rows",len(R))
# brand's own coverage score (known rows only)
for j,b in enumerate(B):
  num=den=0;known=0
  for r in R:
    s=r[2+j]
    if s=="?": continue
    num+=r[1]*v[s];den+=r[1];known+=1
  print(f"{b}: self-score {100*num/den:.0f} on {known}/{len(R)} known rows")
# our parity vs each competitor: over rows competitor does (Y or P weighted)
for j,b in enumerate(B[:-1]):
  num=den=0
  for r in R:
    s=r[2+j]
    if s in("Y","P"):
      w=r[1]*v[s]; den+=w; num+=w*v[r[-1]]
  print(f"Us vs {b}: parity {100*num/den:.0f}")
num=sum(r[1]*v[r[-1]] for r in R); den=sum(r[1] for r in R); print("Us absolute",round(100*num/den))
```
