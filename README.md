# The Gentle Twist — Handmade Floral Art

Storefront for a small floral-art studio: bouquets, potted blooms and wearable
flowers, each petal shaped from chenille stems by hand.

Built with React 19, TypeScript, Vite and Tailwind CSS 4. UI primitives are
shadcn-style components on [Base UI](https://base-ui.com). Routing is a small
dependency-free history router (`src/lib/router.tsx`); shop state (cart,
wishlist) lives in `src/lib/store.tsx` and persists to localStorage.

## Structure

```
src/
  assets/            studio photography + botanical artwork pipeline
  components/
    botanical/       decorative foliage system (parallax/reveal engine)
    shop/            product cards, gallery, collections
    ui/              button, badge, sheet, inputs, accordion…
  lib/
    data.ts          product catalogue + craft content
    images.ts        single registry of every product image
    store.tsx        cart / wishlist / checkout state
    types.ts         domain types, categories, collections, shop constants
  pages/             Home, Shop, Collections, Piece, Cart, Craft, About, 404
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
```
