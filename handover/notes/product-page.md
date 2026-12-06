# Product page notes (`agent/product-page`)

## 2026-12-05 · `/products/[handle]`

### What was built
- `app/products/[handle]/page.tsx`: static params for the 3 catalog handles, `generateMetadata` (title, description, canonical, Open Graph), and the page body inside `<Suspense>` (`ProductView.tsx`) so client navigations reuse one shared app shell (Next 16.5 instant-navigation rule).
- `components/product/`:
  - `ProductBuyBox.tsx`: price, option pickers, "This is a gift" checkbox (passed as `isGift` to `useCart().addItem`), promotion terms next to the CTA (from `brand.promotion`, only when enabled), delivery estimate, square-caps "Add to bag · £59" button, a `role="status"` confirmation with a "View bag" link to `/cart`, and the mobile sticky buy bar (≤900px; turns into "View bag" after adding).
  - `OptionPicker.tsx`: one native radio group per option (`fieldset`/`legend`, arrow keys work), colour swatches or segmented buttons, the option's `help` text linked by `aria-describedby`. The variant is resolved from `product.variants`; an impossible combination disables the button.
  - `DeliveryEstimate.tsx` + `delivery.ts`: computed on the client only (`useSyncExternalStore` with a null server snapshot), so static HTML never shows a stale date and hydration matches. Uses UK time (Europe/London) whatever the shopper's time zone: dispatch today if it is a working day before `brand.shipping.dispatchCutoffHour`, otherwise the next working day; arrival = dispatch + 2 working days (Tracked 48). Weekends handled. Free delivery shown when the item price is at or over `freeOverPence`, otherwise the flat price and the threshold.
  - `ProductDetails.tsx`: specs grid and native `<details>` accordions: Details & specs, Care, Delivery & returns, How the dice roll works.
  - `ProductJsonLd.tsx`: schema.org Product (name, image, description, sku, brand, Offer in GBP with availability and condition). No aggregateRating.
  - `product.module.css`: styles from the `#product` route of the prototype, using the existing tokens (light and dark).
- No shared files were edited. No npm dependencies added.

### How to test
```sh
cd store/storefront
npm install
npm run lint && npm run typecheck && npm run build
npm run dev -- -p 3101
# open http://localhost:3101/products/silk-sleep-set (also silk-pillowcase, contoured-eye-mask)
```
Checked: all 3 handles return 200 with the title and JSON-LD; an unknown handle renders the not-found page with `noindex`; at 360px wide there is no horizontal scroll; picking Midnight + King with "This is a gift" and adding stores `{"variantId":"silk-sleep-set--midnight-king","quantity":1,"isGift":true}` and the header bag count updates; on Saturday 5 Dec the estimate reads "Order now for estimated delivery by Wednesday 9 Dec".

### Deviations from the prototype / brief
- One image per product (the catalog has one), so no thumbnail gallery yet.
- Left out (not approved): "two sets £110" tier, "second pillowcase £29" add-on. Also left out the "£4 less than buying separately" note (the catalog doesn't link a set to its parts) and the "one free size swap" line (not in brand config).
- The "Most chosen" tag from the catalog is not shown on the product page: with no sales yet it is an unproven popularity claim. Suggest the coordinator checks it on the home page cards too.
- The promotion box has no "Full terms" link because there is no terms page yet (see owner tasks).
- Unknown handles: because the page streams, the response status is 200 with `<meta name="robots" content="noindex">` (documented Next.js behaviour with Cache Components), not a hard 404.
- Transit time (2 working days for Tracked 48) is a constant in `components/product/delivery.ts`, because `brand.shipping` has no field for it. Proposed add-only change for the coordinator: `shipping.transitWorkingDays: 2` in `BrandConfig`/`brands/sleep.ts`.

### What's left
- Swap the mock catalog for Medusa (A1); JSON-LD availability is hard-coded to InStock until inventory exists.
- UK bank holidays in the delivery estimate (copy says "estimated" until then).
- Real photography and more images per product (then add thumbnails).
- Set `NEXT_PUBLIC_SITE_URL` so JSON-LD, canonical and Open Graph URLs are absolute (they are root-relative and OG images are omitted without it). Needs adding to `.env.example` (shared file, not touched here).

### Owner tasks
- Publish full promotion T&Cs (CAP 8.17 needs a link from the product page and basket) and approve the start/end date to show.
- Approve or drop the "two sets £110" and "second pillowcase £29" offers.
- Confirm the "free handwritten card" and "prices hidden on the delivery note" gift promises can be fulfilled.
- Confirm specs (momme, grade, care) when samples arrive, and the OEKO-TEX certificate number to show.
