---
title: Content folder guide
description: Internal. What is in content/, how the storefront renders it, and every placeholder that must be filled before launch.
slug: content-readme
last_reviewed: 2026-12-05
internal: true
---

# content/: policies, product copy, pages, SEO and email

Markdown the storefront renders (agent A3) and that Klaviyo emails are built from. Written by agent A7, 2026-12-05. **Everything here is a draft.** Policies need one legal review before launch (FOUNDATION F3-03).

## Layout

| Folder | Files | Rendered at |
|---|---|---|
| `policies/` | `returns`, `shipping`, `privacy`, `cookies`, `terms-of-sale`, `roll-a-6-terms` | `/policies/<slug>` |
| `products/` | `silk-sleep-set` (incl. the £29 second-pillowcase add-on), `silk-pillowcase`, `silk-pillowcase-pair`, `contoured-eye-mask`, `silk-scrunchies` | `/products/<slug>` (long description) |
| `pages/` | `faq`, `about`, `delivery` | `/pages/<slug>` |
| `seo/` | `keyword-map`, `metadata` (internal) · `articles/how-to-choose-a-silk-pillowcase`, `articles/how-to-wash-silk` | Articles at `/journal/<slug>` |
| `marketplace/` | `listings` (internal): titles ≤ 60 characters and bullet specs for Meta Shop and TikTok Shop (D-028) | Not rendered; copied into the catalogue feeds |
| `email/` | `waitlist-launch`, `welcome-1..3`, `_footer` (internal) | Not rendered; copied into Klaviyo |

## Frontmatter (every file)

| Field | Meaning |
|---|---|
| `title` | Page `<h1>` / document title |
| `description` | Meta description and listing summary |
| `slug` | URL slug |
| `last_reviewed` | Date the content was last checked (YYYY-MM-DD) |
| `status: draft` | Show nothing publicly marked draft without the owner's sign-off |
| `internal: true` | Planning file; the storefront must not render it |
| Product extras | `price_gbp`, `colours_launch`, `sizes`, `pack` (the backend's product data is the source of truth; these are for checking) |
| Email extras | `send` (timing and audience) |

Rendering notes for the storefront:
- Policies open with a `> **DRAFT: needs legal review.**` blockquote. Remove it only after the review.
- `<!-- … -->` comments are notes for the owner and reviewers. Strip them when rendering (don't output them in HTML).
- Placeholders are `{{NAME}}`. Substitute from brand config/env at build time, and **fail the build if any `{{…}}` is left** in a public page.

## Placeholders

| Placeholder | What it is | Current value / status | Who decides |
|---|---|---|---|
| `{{BRAND_NAME}}` | Sleep store trading name | Working name "Evenfall"; final name by mid week 2 (F2-01) | Owner |
| `{{PROMO_START}}` | "Roll a 6" start date | Undecided. Suggested: launch day | Owner (M-3) |
| `{{PROMO_END}}` | "Roll a 6" end date | Undecided. Suggested: 31 Mar 2027, then review | Owner (M-3) |
| `{{COMPANY_NUMBER}}` | Quiet Space Ltd company number | After incorporation (F1-03) | Companies House |
| `{{REGISTERED_ADDRESS}}` | Registered office address | After incorporation | Owner |
| `{{OEKO_TEX_CERT}}` | Certificate sentence, e.g. "OEKO-TEX® STANDARD 100, certificate no. XXXX, check it at oeko-tex.com." | **No certificate claim until the number is verified** in the OEKO-TEX Label Check. If none, replace with "Certificate details will appear here once verified." | Owner, after samples |
| `{{SUPPORT_EMAIL}}` | Customer service address | Needs the domain | Owner |
| `{{PRIVACY_EMAIL}}` | Data-rights address (can be the same as support) | Needs the domain | Owner |
| `{{DOMAIN}}` | Store domain, e.g. `https://…` | Needs the brand name | Owner |
| `{{ICO_REGISTRATION_NUMBER}}` | ICO data protection fee registration | After paying the fee (~£52/yr, knowledge/10-legal-ops §1) | Owner |
| `{{GROUP_BRANDS_URL}}` | Page listing Quiet Space Ltd's brands | Not built; could be a simple page on a group domain | Owner / coordinator |
| `{{RETURN_POSTAGE_TERMS}}` | Who pays for change-of-mind returns | **Undecided**. Recommended: "You pay the cost of sending items back, unless they're faulty or we sent the wrong item." | Owner |
| `{{PROMO_ORDER_CAP}}` | Optional max refund per winning order | **Undecided** (commented-out clause) | Owner |
| `{{WAITLIST_PERK_LINE}}` | Launch-email line about any waitlist perk | Undecided (M-2). Recommended: 24-hour early access, no discount | Owner |
| `{{FOUNDER_FIRST_NAME}}` | Email sign-off | Owner's choice of name/persona | Owner |
| `{{PAIR_PACKAGING}}` | How the Pillowcase Pair is packed (gift box, sleeve or pouch) | Undecided | Owner |
| `{{SCRUNCHIE_SPEC}}` | Scrunchie momme/size | From the approved sample | Owner, after samples |
| `{{SCRUNCHIE_PACK_COLOURS}}` | Colours in the 3-pack | From the approved sample | Owner |
| `{{EYE_MASK_FILLING}}` | Mask inner layer/filling | From the approved sample | Owner, after samples |
| `{{SUPABASE_REGION}}`, `{{RAILWAY_REGION}}` | Hosting regions (+ transfer safeguard) for the privacy notice | When accounts are created (A6 OWNER-SETUP) | A6 / owner |
| `{{CART_COOKIE_NAME}}`, `{{CART_COOKIE_DURATION}}`, `{{SESSION_COOKIE_NAME}}`, `{{CONSENT_COOKIE_NAME}}` | Real cookie names set by the storefront | From the built storefront | A3 |
| `{{ANALYTICS_COOKIES_TABLE}}`, `{{ADVERTISING_COOKIES_TABLE}}` | Rows for tracking cookies | When tracking is added (sprint 3) | A3 / coordinator |
| `{{UNSUBSCRIBE_LINK}}`, `{{UNSUBSCRIBE_ALL_LINK}}` | Email unsubscribe links (per brand / all brands) | Klaviyo template tags | Coordinator |

Planned specs (22 momme pillowcase, 19 momme mask, grade 6A, hidden zip, sizes 50 × 75 / 50 × 90 cm) come from the prototype and `stores/sleep/products.md`. They're written as values, not placeholders, but **must be re-checked against the approved samples** before launch.

## Rules every file follows

- No health, sleep-improvement, skin or hair claims (`knowledge/10-legal-ops` §2c). Describe material, spec and use.
- No reviews, ratings, customer counts, "was" prices, countdowns or scarcity.
- No OEKO-TEX (or any certificate) claim until verified.
- Three sales channels (D-028): policies say which terms apply per channel; the dice is own-store only (D-031, proposed) and never appears in marketplace listings.
- Every mention of the dice roll states "1 in 6" and links to the full terms; significant terms block in `email/_footer.md`.
- Competitor structure modelled, never their wording. No competitor names in public copy.
- Decided values used directly: launch Tue 5 Jan 2027 (D-025); delivery to the whole UK plus the Channel Islands and Isle of Man (D-026), with the promotion limited to UK addresses pending owner/legal sign-off; free delivery from £35 (D-022); four Set colours Champagne, Midnight, Mist, Oat (D-023); Pillowcase Pair £69 and second-pillowcase add-on £29 (D-024).
- Copy for the £110 two-set and £79 Complete Set is **not written** (held back as later tests, D-024).
