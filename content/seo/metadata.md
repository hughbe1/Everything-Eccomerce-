---
title: Page metadata (Sleep store)
description: Internal. SEO title, meta description and canonical path for every storefront page. Titles ≤ 60 characters, descriptions ≤ 155, before the brand name is substituted.
slug: seo-metadata
last_reviewed: 2026-12-05
internal: true
---

# Page metadata: Sleep store

> Internal; the storefront reads these values (or the frontmatter of each content file, which matches).
> `{{BRAND_NAME}}` is substituted at build time. Keep titles ≤ 60 and descriptions ≤ 155 characters *after* substitution (the working name "Evenfall" is 8 characters).
> No health, sleep-improvement, skin or hair claims. No "best" claims we can't prove. Prices in descriptions must match the product data.

| Path | SEO title | Meta description | Index |
|---|---|---|---|
| `/` | Mulberry Silk Pillowcases & Sleep Sets \| {{BRAND_NAME}} | 22 momme, grade 6A mulberry silk pillowcases, eye masks and gift sets, dispatched from the UK. Every order has a 1 in 6 chance of being free. | Yes |
| `/products/silk-sleep-set` | Silk Pillowcase & Eye Mask Gift Set, 22 Momme \| {{BRAND_NAME}} | A 22 momme mulberry silk pillowcase and contoured eye mask in a pouch and gift box. £59, dispatched from the UK in 1–2 working days. | Yes |
| `/products/silk-pillowcase` | 22 Momme Mulberry Silk Pillowcase, UK \| {{BRAND_NAME}} | Grade 6A mulberry silk on both sides, hidden zip, Standard or King. £39 in four colours, dispatched from the UK. | Yes |
| `/products/silk-pillowcase-pair` | Silk Pillowcase Pair, 22 Momme Mulberry Silk \| {{BRAND_NAME}} | Two 22 momme mulberry silk pillowcases in one colour and size. £69 for two, free UK delivery, dispatched from the UK. | Yes |
| `/products/contoured-eye-mask` | Contoured Mulberry Silk Eye Mask \| {{BRAND_NAME}} | A contoured 19 momme mulberry silk eye mask that sits away from your eyes, with a silk-wrapped band. £24, dispatched from the UK. | Yes |
| `/products/silk-scrunchies` | Mulberry Silk Scrunchies, 3-Pack \| {{BRAND_NAME}} | Three mulberry silk scrunchies with a covered elastic core and no metal join. £15 for three, dispatched from the UK. | Yes |
| `/pages/faq` | Questions: Silk, Sizes, Delivery & Returns \| {{BRAND_NAME}} | What momme and grade 6A mean, which pillowcase size to choose, how to wash silk, delivery, returns and how the dice roll works. | Yes |
| `/pages/about` | About Us: Silk With the Numbers on the Label \| {{BRAND_NAME}} | A small UK silk shop that prints momme, grade and certificate on every product. Run by Quiet Space Ltd. | Yes |
| `/pages/delivery` | Delivery & Returns \| {{BRAND_NAME}} | Royal Mail Tracked 48 from the UK, free over £35, otherwise £3.95. 14 days from delivery to change your mind. | Yes |
| `/journal/how-to-choose-a-silk-pillowcase` | How to Choose a Silk Pillowcase: Momme, Grade, Labels | What momme, grade 6A and certificates mean, how 19 and 22 momme differ, and how to tell silk from satin before you buy. | Yes |
| `/journal/how-to-wash-silk` | How to Wash a Silk Pillowcase (Machine & Hand) | Step-by-step: washing silk by machine or by hand, which detergent to use, how to dry and iron it, and the mistakes that damage it. | Yes |
| `/policies/returns` | Returns & Refunds \| {{BRAND_NAME}} | 14 days from delivery to change your mind, how to return an item, refunds and faulty goods. | Yes |
| `/policies/shipping` | Delivery Policy \| {{BRAND_NAME}} | Royal Mail Tracked 48, costs, dispatch times, where we deliver and what happens if a parcel is late. | Yes |
| `/policies/roll-a-6-terms` | "Roll a 6" Promotion Terms \| {{BRAND_NAME}} | Full terms: every paid order has a 1 in 6 chance of having its item price refunded. UK residents 18+. Promoter Quiet Space Ltd. | Yes |
| `/policies/terms-of-sale` | Terms of Sale \| {{BRAND_NAME}} | The terms that apply when you buy from {{BRAND_NAME}}, a trading name of Quiet Space Ltd. | Yes |
| `/policies/privacy` | Privacy Notice \| {{BRAND_NAME}} | How Quiet Space Ltd, which runs {{BRAND_NAME}} and other wellness brands, uses and protects your personal data. | Yes |
| `/policies/cookies` | Cookie Policy \| {{BRAND_NAME}} | Which cookies we use, why, and how to change your choice. | Yes |
| `/cart`, `/checkout`, `/order/*`, `/account/*`, `/search` | — | — | **noindex** |

## Structured data

- Product pages: `Product` with `offers` (price, `priceCurrency: GBP`, availability), `brand: {{BRAND_NAME}}`, `material: "Mulberry silk"`. **No `aggregateRating` or `review` until real verified reviews exist.**
- Shipping and returns: `OfferShippingDetails` (Tracked 48, £3.95, free over £35) and `MerchantReturnPolicy` (14 days) on each offer.
- FAQ page: `FAQPage` markup is optional; Google shows FAQ rich results to few sites, but the structure helps AI answers.
- Articles: `Article` with `datePublished`, `dateModified` and a real named author once the owner decides on bylines.

## Merchant Center titles (feed)

Format: brand + product type + key attribute + colour/size. Example: "{{BRAND_NAME}} Mulberry Silk Pillowcase 22 Momme, Champagne, Standard 50×75 cm".
