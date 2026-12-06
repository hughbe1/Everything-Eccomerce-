# Suppliers, product scores and unit economics: Sleep store

> Agent A8, researched 2026-12-05. **Every supplier fact below is the supplier's own listing or website claim.** None is vetted yet. Run the checklist in `knowledge/02-sourcing-fulfillment` §3 on samples before anyone pays for stock.
> USD prices are as listed. Conversions use an **assumed $1 = £0.79**; check the real rate on the day of ordering.
> Builds on `stores/sleep/products.md` (scores of 2026-12-02, optimiser changes of 2026-12-04) and `research/store-ideas/silk-hair.md`.

## 1. Headline findings
1. **Factory prices exist that support our price points.** Examples: 22 momme 6A pillowcase **$9.30–13.20** (Suzhou Taihu Snow Silk, Alibaba, MOQ 2 pieces); boxed 22 mm pillowcase + mask + scrunchies set **$17.90–23.53** (Daranfang Silk, Alibaba, MOQ 50); silk heatless curler **$1.20–6.00** (Made-in-China, MOQ 100) or **$5.25–5.85** (Global Sources, MOQ 10). All checked 2026-12-05.
2. ⚠️ **Import VAT is a cost for us.** We're not VAT-registered, so we can't reclaim the 20% import VAT. With duty (12% used as a **worst-case assumption**: the code for woven silk bed linen is unverified), each £1 of goods lands at about £1.34 before freight. Silk Sleep Set landed cost: **£21–27**, against the £16 estimate in `products.md`. This is the main reason the margins below are lower. Ask the accountant whether voluntary VAT registration (open question P0-06) changes this.
3. ⚠️ **MOQ × 4 colours (D-023).** Several factories set MOQ **per colour or style**: 50 at DreamSilk, 100 at Pujun. So 4 colours × 2 sizes could mean 200–400+ units, not ~50 sets. Taihu Snow (MOQ 2) and stock-colour suppliers avoid this. **Ask every supplier: "MOQ per colour, using your stock colours?"**
4. **TikTok Shop needs UK stock** (UK pickup and returns address). None of these suppliers holds UK stock for us, so the plan is: import → hold at home (or a UK 3PL) → ship to all three channels. UK wholesalers on Faire hold UK stock but cost too much for our prices (§3c). They're an emergency backup only.

## 2. Product scores (rubric `knowledge/01-product-research` §2, re-scored 2026-12-05 with the new evidence)
Margin points use gross margin = (price − mid landed cost) ÷ price, linear: 40% = 0 points, 70% = 20 points.
| # | Product | Price | Problem /15 | Demo /15 | Margin /20 | Demand /15 | Compet. /10 | Fulfil /10 | Compl. /10 | Repeat /5 | **Score** | Was | Evidence for demand |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Silk heatless curler set (rod + 2 scrunchies) | £25 | 12 | 15 | 20 | 14 | 6 | 10 | 9 | 4 | **90** | — | Kitsch's "no heat" headline in 2,043 ads; ~243k searches in 7 days (vendor); SILKE curler on Boots gifting tables |
| 2 | Contoured silk eye mask | £24 | 11 | 12 | 20 | 13 | 6 | 10 | 9 | 3 | **84** | 74 | Drowsy's hero (2,015 reviews); 3D masks 24K–57K sold (TikTok US) |
| 3 | Overnight Hair Set (curler + scrunchies + bonnet + pouch) | £49 | 11 | 13 | 20 | 9 | 8 | 9 | 9 | 4 | **83** | — | Bundle of proven parts; no direct sales proof |
| 4 | Silk bonnet | £29 | 11 | 10 | 20 | 12 | 6 | 10 | 9 | 3 | **81** | — | SILKE's hero wrap at £55; bonnets 1.7K–2.8K sold (TikTok US) |
| 5 | Single 22 momme pillowcase | £39 | 10 | 12 | 18 | 14 | 4 | 9 | 9 | 3 | **79** | 80 | Quince 9,015 reviews; Blissy 161K–176K sold. Quince £30 and M&S £30 make it hard to stand out |
| 6 | **Silk Sleep Set** (case + mask + pouch + box) | £59 | 11 | 13 | 13 | 13 | 6 | 9 | 9 | 3 | **77** | 86 | Sets proven (Drowsy, Slip, Quince £50 set). Score falls on landed cost and the Quince set |
| 7 | Silk scrunchies 3-pack | £15 | 8 | 9 | 20 | 11 | 5 | 10 | 10 | 4 | **77** | 66 | SILKE 3-pack in 177 Boots stores; Kitsch sleep scrunchies sold out at Cult Beauty |
| 8 | Pillowcase Pair (2 × 22 momme) | £69 | 10 | 12 | 13 | 12 | 7 | 9 | 9 | 3 | **75** | — | Blissy's buy-more bundles; no direct UK proof |
| 9 | Silk hair ties 4-pack | £12 | 7 | 7 | 20 | 9 | 5 | 10 | 10 | 4 | **72** | — | SILKE 4-pack at Boots |
| 10 | Silk claw-clip wrap | £14 | 6 | 8 | 20 | 6 | 6 | 10 | 10 | 3 | **69** | — | Weak evidence → park |
Compliance is 9, not 10, for most products: the temptation to make hair or skin claims, and exact fibre labelling ("100% mulberry silk"), must be managed (`knowledge/10-legal-ops` §2c). The **Second-pillowcase add-on £29** is an offer, not a product, so it's costed in §4 but not scored.

## 3. Candidate suppliers (vetting status: none sampled yet)
### 3a. China factories: silk sleep and silk hair (all claims from their own pages, checked 2026-12-05)
| Supplier | Where listed | Products | Unit price | MOQ | Lead time | Certs (claimed) | Samples | Notes |
|---|---|---|---|---|---|---|---|---|
| **Suzhou Taihu Snow Silk Co.** | Alibaba (taihuxue.en.alibaba.com); exhibits at Heimtextil | Pillowcases 16/19/22/25 momme, 6A; duvets | $9.30–13.20 per case | **2 pieces** | Ask | OEKO-TEX Standard 100; factory inspection reports on profile | Yes (MOQ 2) | Lowest MOQ: lets us do 4 colours without 200+ units |
| **Daranfang Silk** | Alibaba (daranfangsilk.en.alibaba.com) | **22 mm gift set: case + mask + scrunchies**; boxed sets | $20.81–23.53 (set); $17.90–20.40 (boxed set, custom logo) | 50 | Ask | Some listings say OEKO-TEX 100 | Ask | Closest ready-made match to the Silk Sleep Set |
| **Jiaxin Silk** | chinesesilk.com | Pillowcases, logo and box options | Ask | 50 | **Samples 7 days; 7 days per 100 pcs**, 15 days per 1,000 | OEKO-TEX; 6A | Yes | "38 years' experience" (own claim). Fast enough for the 5 Jan launch (D-025) |
| DLSilk | dlsilk.com | Custom/printed pillowcases | Ask | 50 | Samples 3–7 working days | OEKO-TEX 100 "can be produced with" (per order, not by default) | Yes | Ask whether the certificate covers our fabric lot |
| Ysilks (Suzhou Yasha) | ysilks.com | Pillowcases, OEM | Ask | 50 | Sampling 3–5 days | OEKO-TEX | Yes | — |
| DreamSilk | dreamsilken.com | Pillowcases, bedding | Ask | 50 **per style** | Bulk 15–25 days after sample approval | Ask | Yes | Per-style MOQ: 4 colours = 200 |
| Pujun Textile | pujuntex.com | Private-label pillowcases | Ask | 100 **per colour** | Samples 7–10 working days; bulk 15–25 | SGS testing to OEKO-TEX 100 Class II "on request" | Yes | MOQ too high for D-023 at launch |
| Wujiang Bozi Textile | made-in-china.com | Pillowcases | $6.50–12.00 | 50 | Ask | Not stated | Ask | Cheapest; specs unconfirmed |
| Pinghu Sinotex Yijia | globalsources.com | Silk curling rod | $5.25–5.85 | **10** | 15–25 days | Not stated | Ask | **Sponge core**: ask the fabric % |
| Unnamed Zhejiang curler factories | made-in-china.com | 100% mulberry silk heatless curl set | $1.20–6.00 (one at $3) | 100 | Ask | Not stated | Ask | Ask silk factories above to quote curlers too (one shipment) |
Eye mask, bonnet and scrunchie factory prices were **not found** in search. Get them in the same RFQ (§5).

### 3b. Dropship (fallback only)
CJdropshipping: no UK-warehouse silk pillowcase found in search (2026-12-05). Unverified; check in the CJ app. TikTok Shop needs UK dispatch, and premium silk needs a sample check, so dropship is a fallback, not the plan (D-010).

### 3c. UK wholesale with UK stock (Faire; backup for gaps or emergencies)
| Brand | Min order | UK stock? | Certs | Fit |
|---|---|---|---|---|
| Holistic Silk Ltd | £250 | Ships from UK (listing delivery estimate from Jul 2025, may be stale) | Ask | Backup UK stock; wholesale price unread |
| Good Planet Company | £60.42 | Ask | OEKO-TEX Standard 100 (stated) | Small test buys |
| SilkSleek | £150 / £250 | Ask | Not stated | — |
| safistyle (22 momme mask) | £76 | Ask | Ask | Wholesale £27.36 is **above our £24 retail**, so no |
| Moonberry Silk (19 momme mask) | £379.99 | Ask | Ask | Wholesale £25.84: no |
Faire minimums are order values, not piece counts (faire.com listings, 2026-12-05). Faire wholesale prices sit near our retail prices, so Faire is **not** a margin route for us.

## 4. Unit economics at our prices (D-022 to D-024)
Assumptions, all estimates:
- Landed = (FOB × 0.79 + freight per unit) × 1.12 duty × 1.20 import VAT.
- Freight per unit by express air: £0.10–1.50, assumed by weight.
- Delivery to customer: £1.50 large letter, £2.00–3.50 Tracked 48 (the method in `products.md`).
- Own store: payment fees 2% + 25p; returns allowance 5%; dice roll expected cost = price ÷ 6 (D-015, own store only).
- TikTok Shop: 9% commission + 15% creator commission (assumed) + £0.50 self-ship fee + 5% returns; no dice (D-031).
| Product | Price | FOB (USD) | Landed £ (low–high) | Own store contribution (low–high) | …after dice | TikTok Shop contribution (low–high) |
|---|---|---|---|---|---|---|
| Silk Sleep Set | £59 | $17.90–23.53 (Daranfang) | £21.0–27.0 | £24.1–30.1 (41–51%) | **£14.3–20.3** | £10.9–16.9 (18–29%) |
| Pillowcase Pair | £69 | 2 × $9.30–13.20 + box | £22.8–32.2 | £28.3–37.6 (41–54%) | £16.8–26.1 | £12.8–22.2 (19–32%) |
| Single pillowcase | £39 | $9.30–13.20 (Taihu Snow) | £11.0–15.1 | £17.9–22.1 (46–57%) | £11.4–15.6 | £9.1–13.2 (23–34%) |
| 2nd-pillowcase add-on (incremental, +£0.50 postage) | £29 | $9.30–13.20 | £11.0–15.1 | £11.1–15.3 | £6.3–10.4 | £4.5–8.6 |
| Contoured silk eye mask | £24 | $3–6 (**unverified**) | £3.6–6.8 | £13.8–17.0 (57–71%) | £9.8–13.0 | £8.3–11.5 (34–48%) |
| Silk scrunchies 3-pack | £15 | $1.50–3 (**unverified**) | £1.9–3.5 | £8.8–10.3 (58–69%) | £6.3–7.8 | £5.2–6.8 (35–45%) |
| Silk heatless curler set | £25 | $1.20–6.00 | £1.7–6.8 | £14.2–19.3 (57–77%) | £10.1–15.2 | £8.5–13.6 (34–54%) |
| Silk bonnet | £29 | $3–6 (**unverified**) | £3.7–6.9 | £17.8–21.0 (61–72%) | £13.0–16.2 | £11.2–14.4 (39–50%) |
| Overnight Hair Set | £49 | $6.70–17.00 (sum of parts) | £8.3–19.3 | £23.1–34.0 (47–69%) | £14.9–25.8 | £12.0–23.0 (25–47%) |
| Silk hair ties 4-pack | £12 | $1.20–2.50 (**unverified**) | £1.4–2.8 | £6.6–8.0 (55–67%) | £4.6–6.0 | £3.7–5.1 (31–43%) |
| Silk claw-clip wrap | £14 | $1.50–3 (**unverified**) | £1.7–3.3 | £8.0–9.5 (57–68%) | £5.6–7.2 | £4.6–6.2 (33–44%) |
**What this means:**
- At the **high** quote, the £59 set falls **below the £20 guard-rail after the dice** (£14.3). That guard-rail comes from `products.md`, the optimiser's rejection of a £49 set. **Target ≤ $19 FOB for the set**, or a build from components: case ~$11 + mask ~$4 + pouch ~$1 + box ~$2.
- The pair and the hair products carry the margin. On TikTok Shop, lead with the **curler, mask and Pair**, not the £59 set.

## 5. RFQ to send (paste into Alibaba or email; ≤ 30 min for 3 suppliers)
Ask every supplier for:
1. Unit price at 50 / 100 / 200 for: 22 momme 6A pillowcase (UK standard 50×75 cm, hidden zip); 19 or 22 momme contoured eye mask; 3-pack scrunchies; heatless curler set; bonnet; drawstring pouch; rigid gift box with our logo.
2. **MOQ per colour** if we use your stock colours (we need 4 colours, D-023).
3. OEKO-TEX Standard 100 **certificate number and expiry**, plus which articles it covers. We check it on oeko-tex.com label check before listing.
4. Lead time for samples by express (DHL/FedEx) to the UK, and for bulk by express air.
5. Fibre-content labels sewn in ("100% mulberry silk") and care labels for UK sale.
6. Defect and return policy in writing.
Sample check on arrival: seam strength, zip, colour match, momme by weight (weigh the case), burn test on an offcut, smell, packaging. Film the unboxing for content.

## Sources (checked 2026-12-05)
taihuxue.en.alibaba.com; heimtextil.messefrankfurt.com (Suzhou Taihu Snow Silk exhibitor page); daranfangsilk.en.alibaba.com; chinesesilk.com/silk-pillowcase/silk-pillowcase-manufacturer.html; dlsilk.com; ysilks.com; dreamsilken.com/custom-silk-pillowcase; pujuntex.com; made-in-china.com (Mulberry_Silk_Bedding, Hair-Roller listings); globalsources.com (Pinghu Sinotex Yijia); faire.com listings (Holistic Silk, Good Planet Company, SilkSleek, safistyle, Moonberry Silk); treayo.com/en/hs/uk/6302100000 (12% knitted bed linen, not confirmed for woven silk); quince.com/uk (retail benchmark).
