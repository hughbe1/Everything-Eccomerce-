# A7 content notes: legal drafts, product copy, SEO, email (2026-12-05)

> Branch `agent/content`. Owns `content/**` and this file only. Nothing here is final: the coordinator copies accepted rows into `decisions/DECISIONS.md` / `learnings/LEARNINGS.md`.

## 1. What I built

| Area | Files | Definition of done |
|---|---|---|
| Policies (all start "DRAFT: needs legal review") | `content/policies/returns.md`, `shipping.md`, `privacy.md`, `cookies.md`, `terms-of-sale.md`, `roll-a-6-terms.md` | ✅ 14-day returns (D-018) with CRA faulty-goods rights; delivery; privacy under UK GDPR with all 7 processors + Royal Mail; cookies; terms of sale; promotion terms covering every row of §2b |
| Multi-store (T3-HANDOVER/04 §3) | `privacy.md`, `terms-of-sale.md`, `about.md`, `roll-a-6-terms.md`, `email/_footer.md` | ✅ Quiet Space Ltd named as running several wellness brands; per-brand consent + separate optional group box; soft opt-in limited to the brand bought from; one shared customer record; "unsubscribe from all brands" link; promotion terms scoped per brand shop |
| Product copy | `content/products/*.md` (4) | ✅ Set £59, Pillowcase £39, Eye Mask £24, Scrunchies 3-pack £15; Champagne + Midnight, Mist and Oat "coming later"; spec-led; no health/sleep/skin/hair claims; OEKO-TEX is a placeholder |
| Pages | `content/pages/faq.md`, `about.md`, `delivery.md` | ✅ |
| SEO | `content/seo/keyword-map.md`, `metadata.md`, `articles/how-to-choose-a-silk-pillowcase.md`, `articles/how-to-wash-silk.md` | ✅ Map has intent + target page + an "avoid" list; volumes left blank (no live data here); metadata for every page incl. noindex list and schema notes |
| Email | `content/email/waitlist-launch.md`, `welcome-1/2/3.md`, `_footer.md` | ✅ PECR footer with per-brand and all-brand unsubscribe; paste-ready "significant terms" block for the dice (marketing asked for this) |
| Guide | `content/README.md` | ✅ Layout, frontmatter fields, rendering rules and **every placeholder** with status and owner |

Every file has frontmatter `title`, `description`, `slug`, `last_reviewed` (+ `status: draft`, `internal: true` for planning files).

**Not written on purpose:** copy for the £110 two-set and £79 Complete Set (held back, D-024); the "one free size swap" (not approved); any certificate claim.

**Update 2026-12-05 (owner decisions from the coordinator):** D-022 free delivery from £35 is now written in everywhere (the placeholder is gone). D-023: four colours (Champagne, Midnight, Mist, Oat). D-024: new `content/products/silk-pillowcase-pair.md` (£69) and a "second pillowcase, £29" section on the set page, plus FAQ, launch email, metadata and keyword-map entries. Delivery area placeholder now also leaves Northern Ireland undecided.

**Update 2 (2026-12-05):** D-025 launch Tue 5 Jan 2027 is written into the launch email. D-026: delivery policy, delivery page, FAQ and terms of sale now cover the whole UK plus the Channel Islands and Isle of Man, with the Channel Islands customs line (possible import duty/GST paid on delivery, longer delivery). `{{LAUNCH_DATE}}` and `{{DELIVERY_AREA}}` placeholders are gone. Dice dates stay `{{PROMO_START}}`/`{{PROMO_END}}`.

**Update 3 (2026-12-05): D-028, D-029, D-031**
- **Marketplace listings:** new `content/marketplace/listings.md`: one listing per product (set, pillowcase, pair, mask, scrunchies), titles 41–53 characters with the working name and no claims, plus bullet specs. The £29 add-on is own-store only.
- **Policies by channel:**
  - Terms of sale §1a has a table: own site, Facebook/Instagram shop (pays on our site, so our terms apply) and TikTok Shop (our terms **plus** TikTok Shop's terms and returns process, customer gets whichever is better, legal rights always apply).
  - Returns: TikTok Shop orders start returns in the TikTok app.
  - Delivery: TikTok's checkout delivery price applies to TikTok Shop orders.
  - Privacy: TikTok Shop order data; TikTok as a separate controller; the Meta Pixel and TikTok Pixel, plus server-side events, only with consent; joint-controller wording.
  - Cookies: names the Meta Pixel and TikTok Pixel.
- **D-031 (now accepted, update 4):** promotion terms §3 now has a "Which orders are included" table (own-website checkout: yes; TikTok Shop: no; any Meta in-app or marketplace checkout: no). **Interpretation to confirm:** Meta currently sends buyers to our checkout (D-028), so a buyer who comes from Instagram and pays on our site is an own-store order and gets a roll; only a checkout run inside Meta's apps is excluded. Excluding everyone who arrives from Meta would be unworkable (we can't reliably tell) and unfair to ad visitors. A2 should roll on the own-store sales channel only and never on TikTok-synced orders. Earlier note: promotion terms, FAQ, email promo block and terms of sale now say the dice covers orders paid on our website only (Meta Shop orders pay on our site, so they're included). If the owner rejects D-031, revert those lines and get marketplace-rule legal advice first.
- **D-029:** the structures used (spec-led product pages, buying guide → table → checklist → FAQ, short marketplace titles + spec bullets) follow patterns common to well-reviewed UK silk/bedding brands and TikTok Shop bestsellers. Wording is all ours.

**Couldn't cover (needs a browser or the owner):**
- The D-029 evidence check (review ratings ≥ 4.5, ads live 30+ days, TikTok Shop bestseller lists) for specific competitors. I couldn't read TikTok Shop, Trustpilot or the Ad Library from here, so no teardown was added; the modelling is pattern-level only.
- TikTok Shop UK listing rules (title length, banned words, textile category requirements), the seller-of-record/refund flow and island coverage. They aren't verified, and each is marked "re-check" in the files.
- Meta's and TikTok's exact UK/EU controller entities and joint-controller terms. Written from general knowledge, marked LEGAL REVIEW.
- Real pixel cookie names and durations (the cookie table placeholders stay until A3 adds tracking).

**⚠️ Compliance flags for the coordinator:**
- **"Most chosen" tag (D-027).** Not used anywhere in `content/`. In the storefront/prototype it's a factual claim ("more people choose this than anything else"). With no sales before launch it can't be true, so it's a misleading-practice risk under the DMCC Act 2024 / CPRs (knowledge/10-legal-ops §2). **Before launch: either back it with real order data (e.g. most units sold in the last 30 days, checked and dated) or change it to a non-factual label such as "Our pick" or "Start here".** A3 should make the label text a brand-config value so it can change without code.
- **Dice roll and island orders (D-026).** The promotion terms are written for UK law (Gambling Act 2005), which doesn't cover Jersey, Guernsey or the Isle of Man; they have their own gambling laws. I wrote the terms so **island orders don't get a roll** (safest default, matches the storefront's "UK residents 18+"). This needs: owner OK (question 8 below), legal review, and A2/A3 to skip the roll and show the exclusion for JE/GY/IM postcodes.

**Assumptions to confirm (coordinator/owner):**
- D-023 names the Set. I applied the four colours to the single Pillowcase, Pair and Eye Mask too, since they're the same silk stock. Change back if singles launch in fewer colours.
- The £29 add-on: same colour and size as the set's pillowcase, only with the set, one per set, packed with the set (no own gift box). Matches the prototype; A3 should build the same rules.
- Pair packaging is a placeholder `{{PAIR_PACKAGING}}`.

## 2. How to check it
- Placeholders: `grep -rhoE "\{\{[A-Z0-9_]+\}\}" content | sort -u` → all listed in `content/README.md`.
- Claims sweep: `grep -rniE "improv|better sleep|frizz|wrinkle|anti-?ageing|cures?|insomnia" content` should only hit "we don't claim" sentences and the SEO avoid list.
- Storefront (A3): render `content/**` except `internal: true`; strip `<!-- -->`; fail the build on any leftover `{{…}}`.

## 3. Mismatches found (please resolve; I didn't edit other agents' files)

| # | Where | Issue | Suggested fix |
|---|---|---|---|
| 1 | `store/storefront/brands/sleep.ts` (agent/storefront-scaffold) `promotion.terms` | Missing **start/end dates**, "to your **original payment method**" and a **link to full T&Cs**, all required before purchase by §2b / CAP 8.17 | Use the "Summary" paragraph in `content/policies/roll-a-6-terms.md` (or the block in `content/email/_footer.md`) verbatim, plus a link to `/policies/roll-a-6-terms` |
| 2 | `brands/sleep.ts` £35 vs `handover/HANDOVER.md` £50 | **Resolved by D-022 (£35).** HANDOVER.md still says £50 | Coordinator: update HANDOVER.md |
| 3 | `brands/sleep.ts` "UK residents 18+" vs D-026 island delivery | Island orders would see the dice terms but aren't UK residents | Show "UK delivery addresses only" in the promo text; A2 skips the roll for JE/GY/IM postcodes (see compliance flags) |
| 4 | Prototype `mockups/sleep-store/index.html` promo fine print: "Runs from [launch date] until further notice, with 30 days' notice of any end date" | §2b needs a stated end date | Use `{{PROMO_START}}`–`{{PROMO_END}}` as in the terms |
| 5 | Prototype product page: "One free size swap", "Two sets £110" | Not approved (D-024 approves only the £69 pair and £29 add-on) | Don't carry these two into the storefront. Prototype also shows only Champagne and "Mist and Oat arrive later"; D-023 makes all four launch colours |
| 6 | `marketing/email/04` and `07` link to `{{DOMAIN}}/promotion-terms` and `{{DOMAIN}}/privacy` | Content slugs are `/policies/roll-a-6-terms` and `/policies/privacy` | Pick one URL scheme (or add redirects) |
| 7 | `marketing/email/` 01–03 and 07 overlap with `content/email/` | Two launch emails | Proposal: `marketing/email/` = pre-launch waitlist sequence (incl. launch day); `content/email/welcome-1..3` = the store's **post-launch** welcome flow; `content/email/_footer.md` = the one footer + promo block. Coordinator picks one launch email |
| 8 | `stores/sleep/brand.md` §4 taglines "Hotel-quality sleep…" and "Sleep cooler. Wake better." | Sleep-improvement claims under §2c | Retire them; keep "Luxury silk, honestly priced." |
| 9 | `stores/sleep/angles.md` script S1: "OEKO-TEX certified… the same spec luxury brands use" | Certificate claim before verification; unevidenced equivalence | Rewrite after the certificate is verified; drop "same spec" |
| 10 | `stores/sleep/CLAUDE.md` §1 promise "Sleep cooler, wake better" | Same as #8 | Update positioning line |
| 11 | Waitlist form consent wording (A4, from `marketing/email/00`) | Must be **per brand** under the group consent model, with any group box separate and unticked | Keep "email me about {{BRAND_NAME}}"; add an optional, unticked "and Quiet Space Ltd's other wellness brands" box only if the owner wants group marketing |

## 4. Questions for the owner (plain English, recommended option first)
1. **Return postage:** when someone simply changes their mind, who pays to post it back? *Recommended: the customer pays, unless the item is faulty or wrong.* (If we don't say, the law says we pay.)
2. **Dice dates:** when does "Roll a 6" start and end? *Recommended: launch day to 31 March 2027, then review.* The terms must state both.
3. ~~Free delivery threshold~~ Answered: £35 (D-022).
4. ~~Where we deliver~~ Answered: whole UK + Channel Islands + Isle of Man (D-026).
5. **Cap on a winning order:** should a 6 refund be capped (for example, at £150 of items)? *Recommended: yes, a cap, so one big order can't cost more than we budgeted.*
6. **Emails across brands:** when Studio and Ritual launch, should Sleep customers ever hear about them? *Recommended: only if they tick a separate, unticked box. Never automatically.*
7. **Pillowcase Pair packaging:** gift box, or a simpler sleeve? *Recommended: the same midnight gift box, so the pair works as a gift too (check the cost per box with the supplier).*
8. **Dice roll for island orders:** orders to the Channel Islands and Isle of Man would be covered by their own gambling laws, which we haven't checked. Should those orders get a dice roll? *Recommended: no roll for island orders at launch (the terms already say so); revisit after legal advice.*
9. **Same price on every channel?** TikTok Shop charges fees, so there's a pull to price higher there. *Recommended: same price everywhere, so "same price for everyone" in our copy stays true; absorb TikTok's fees or don't list low-margin items there.*

## 5. Owner tasks this creates
- [ ] Answer the 6 questions above (10 m)
- [ ] Pay the ICO data protection fee (~£52/yr, knowledge/10-legal-ops §1) and send the registration number (15 m)
- [ ] After samples: confirm scrunchie spec and pack colours, eye-mask filling, weave and zip; verify the OEKO-TEX number in Label Check (20 m)
- [ ] Pull UK search volumes for `content/seo/keyword-map.md` from your SEO tool (30 m)
- [ ] Legal review (F3-03): send all six policies, not just the promotion terms; specifically ask the 3 questions in the `LEGAL REVIEW` comments (hygiene exception, soft opt-in across trading names, anonymised data product) (45 m)
- [ ] Choose an email sign-off name for `{{FOUNDER_FIRST_NAME}}` (2 m)

## 6. Proposed DECISIONS rows
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-05 | **Group marketing consent:** marketing consent is per brand; a separate, unticked, optional box covers Quiet Space Ltd's other brands; soft opt-in only for the brand bought from; one "unsubscribe from all brands" link in every email; one shared customer record for service, fraud and data rights | PECR/UK GDPR consent must be specific; customers know the brand, not the company; keeps the per-store data clean for the benchmark product | One group-wide list; per-brand only with no group option | Studio launch or any ICO guidance change | Proposed |
| D-0xx | 2026-12-05 | **Change-of-mind return postage paid by the customer**; we pay for faulty/wrong items | Keeps D-018 low-cost; must be stated or we pay by law | We pay all returns | Return rate > 8% or complaints | Proposed: owner to answer Q1 |
| D-0xx | 2026-12-05 | **Content placeholders:** every undecided value in `content/` is a `{{TOKEN}}` listed in `content/README.md`; the storefront build fails if one is left | One place to update; no wrong values go live | Hard-code current guesses | Launch | Proposed |

## 7. Proposed LEARNINGS rows
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-05 | `store:all` `stage:legal` | ⚠️ Gotcha | Short promotion text (announcement bars, product-page blurbs) tends to drop the end date, payment-method and terms link; CAP 8.17 needs them before purchase. Keep one paste-ready significant-terms block and reuse it | Mismatch #1 and #4 above (storefront config, prototype) | Any page, ad or email mentioning the dice |
| L-0xx | 2026-12-05 | `store:sleep` `stage:seo` | ⚠️ Gotcha | The highest-demand silk queries (hair loss, acne, anti-ageing, frizz, insomnia) are claim traps under §2c; target spec, care and gift queries instead and list the traps in the keyword map | `content/seo/keyword-map.md` §4 | Keyword research for any wellness store |
| L-0xx | 2026-12-05 | `store:all` `stage:legal` | ⚠️ Gotcha | Consumer Contracts Regs: "unused only" can't block a change-of-mind return; we can only deduct for diminished value. Write policies that way | `content/policies/returns.md` legal-review note | Every store's returns policy |

## 8. What's left
- Legal review and placeholder fill (owner tasks above).
- Search volumes in the keyword map.
- A `/gifts` landing page and a pillowcase-size guide (keyword map §2–3) once volumes justify them.
- Post-purchase flow (thanks → care → review request at day 10–14, real reviews only) when the order emails are built.
