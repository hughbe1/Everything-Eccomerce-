# Storefront (Next.js)

One codebase, themed per brand (`brands/<store>.ts`). Sleep is the only active brand.

## Run it
```sh
cd store/storefront
npm install
npm run dev        # http://localhost:3000
npm run lint && npm run typecheck && npm run build
```
Node ≥ 22. Copy `.env.example` to `.env.local` to change the brand name or store.

## How it is put together
| Path | What | Notes |
|---|---|---|
| `brands/sleep.ts` | Brand name token, announcement, shipping rules, promotion copy | No brand values in components |
| `lib/catalog.ts` | **Mock** products shaped like Medusa product → options → variants | Swap for the Medusa store API once agent A1's backend exists |
| `lib/cart.tsx` | Shared basket (`useCart()`), client-side + localStorage | Prices are re-read from the catalog, never from storage |
| `lib/shipping.ts`, `lib/money.ts` | Shipping rule (free over £35, else £3.95) and GBP formatting | All money is integer pence |
| `app/globals.css` | Design tokens and shared components from `mockups/sleep-store/index.html` | Light and dark mode |

## Parallel work: who owns what
Two branches build on this scaffold at the same time. To avoid conflicts each stays in its own paths.

| Branch | Owns |
|---|---|
| `agent/product-page` | `app/products/**`, `components/product/**` |
| `agent/checkout` | `app/cart/**`, `app/checkout/**`, `app/thank-you/**`, `app/api/checkout/**`, `components/checkout/**`, `lib/payments/**` |

Shared files (`lib/*`, `brands/*`, `app/globals.css`, `app/layout.tsx`, `components/Header.tsx`, `components/Footer.tsx`): **add only, don't change existing behaviour**. If you need a real change there, note it in the PR description.
