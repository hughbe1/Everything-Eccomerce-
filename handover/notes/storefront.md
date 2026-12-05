# Storefront notes

## 2026-12-05 · Scaffold (`agent/storefront-scaffold`)
- Built `store/storefront` as a plain Next.js app (not the Medusa starter) with a mock catalog, so the product page and checkout can be built in parallel before the backend exists. `lib/catalog.ts` is the only file to change when Medusa is ready.
- Products: Silk Sleep Set £59, Silk Pillowcase £39, Contoured Eye Mask £24 (stores/sleep/products.md, 2026-12-04). Launch colours Champagne and Midnight; sizes Standard and King. Proposed prices (Pillowcase Pair £69, second pillowcase add-on £29, two sets £110) are left out until the owner approves them.
- Images are the prototype's AI mock-ups and keep their label.
- **Proposed decision (for the coordinator):** storefront starts from plain Next.js rather than the Medusa Next.js starter; revisit when A1's backend lands.
