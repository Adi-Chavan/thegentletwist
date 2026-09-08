# The Gentle Twist - Handmade Floral Art

Storefront for a small floral-art studio: bouquets, potted blooms and wearable
flowers, each petal shaped from chenille stems by hand.

Built with React 19, TypeScript, Vite and Tailwind CSS 4. UI primitives are
shadcn-style components on [Base UI](https://base-ui.com). Routing is a small
dependency-free history router (`src/lib/router.tsx`); shop state (cart,
wishlist) lives in `src/lib/store.tsx` and persists to localStorage.

**Deploying?** See [DEPLOYMENT.md](DEPLOYMENT.md) for the full Cloudflare
Pages / Razorpay / Google Sheets setup, step by step.

## Structure

```
src/
  assets/            studio photography + botanical artwork pipeline
  components/
    botanical/       decorative foliage system (parallax/reveal engine)
    shop/            product cards, gallery, collections
    ui/              button, badge, sheet, inputs, accordion.
  lib/
    catalogue.ts     purchasable core: ids, prices, stock, shipping, promos
    checkout.ts      shared checkout contract + customer field rules
    data.ts          product content assembled from the catalogue
    images.ts        single registry of every product image
    store.tsx        cart / wishlist / checkout state
    types.ts         domain types, categories, collections, shop constants
  pages/             Home, Shop, Collections, Piece, Cart, Checkout, Craft, About, 404
functions/
  api/
    checkout.ts      POST /api/checkout — server-side order endpoint
scripts/
  optimize-botanical.mjs   AVIF/WebP/PNG derivatives (runs on predev/prebuild)
```

## Commands

```sh
npm install
npm run dev       # start dev server (regenerates botanical derivatives first)
npm run build     # typecheck + production build
npm run lint      # oxlint
npm run preview   # preview the production build
npx wrangler pages dev   # run the SPA + functions locally (reads .dev.vars)
```

## Checkout & payments

`POST /api/checkout` — a Cloudflare Pages Function (`functions/api/checkout.ts`)
— is the only place an order is accepted. The storefront is untrusted: the
endpoint re-resolves every line against the catalogue
(`src/lib/catalogue.ts`), re-checks stock, re-runs the shared field rules
(`src/lib/checkout.ts`) and recomputes subtotal, shipping, discount and total
server-side. A client-provided price can never reach an order.

When Razorpay keys are configured, the endpoint also creates a Razorpay order
for the exact payable amount and returns it for the payment hand-off:

- Production — set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` as Pages
  environment variables (dashboard, or `npx wrangler pages secret put ...`).
- Local — copy `.dev.vars.example` to `.dev.vars` (git-ignored) and run
  `npx wrangler pages dev`.

Without keys the endpoint still accepts orders and returns `payment: null` —
nothing is charged, which keeps the flow usable while keys are pending.

Gateway failures — network errors, rejections, malformed responses — return
HTTP 502 with a customer-safe message and are logged server-side with a status
code only: the key secret is never logged, returned, or shipped to the browser
bundle. No order is reported as paid at this stage; payment confirmation is a
separate, verified step.