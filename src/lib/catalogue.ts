/**
 * Catalogue — the purchasable core of the product data.
 *
 * Every product's identity (id, slug, name, category, collection), pricing
 * (price, variant price overrides) and availability (stock, variant stock
 * overrides, active) lives here exactly once, with zero asset or storefront
 * imports — so this module can be imported by any runtime: the browser
 * bundle (via `@/lib/data`, which assembles the full products from it) and
 * a future server-side checkout function alike.
 *
 * The checkout function must never trust client-provided prices: it resolves
 * each order line's amount from this catalogue by (productId, variantId),
 * re-checks stock, and recomputes shipping/discounts from the same rules
 * exported below.
 */

export type CategoryId = "bouquets" | "stems" | "pots" | "hair" | "custom"

export type CollectionId =
  | "bouquet-collection"
  | "bloom-collection"
  | "potted"
  | "wearable"
  | "custom"

export type ProductId = "p01" | "p02" | "p03" | "p04" | "p05" | "p06" | "p07" | "p08" | "p09" | "p10" | "p11"

/** A sellable variant. `price`/`stock` override the product defaults when set. */
export interface CatalogueVariant {
  id: string
  name: string
  hex: string
  price?: number
  stock?: number
}

/** The purchasable core of a product — identity and numbers only. */
export interface CatalogueProduct {
  id: ProductId
  slug: string
  name: string
  category: CategoryId
  collection: CollectionId
  price: number
  stock: number
  /** Whether the product is currently listed in the storefront. */
  active: boolean
  variants: CatalogueVariant[]
}

export const CATALOGUE: CatalogueProduct[] = [
  {
    id: "p01",
    slug: "single-sunflower-bouquet",
    name: "Single Sunflower Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 300,
    stock: 12,
    active: true,
    variants: [{ id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441" }],
  },
  {
    id: "p02",
    slug: "double-sunflower-bouquet",
    name: "Double Sunflower Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 549,
    stock: 9,
    active: true,
    variants: [{ id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441" }],
  },
  {
    id: "p03",
    slug: "rose-bouquet",
    name: "Rose Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 249,
    stock: 10,
    active: true,
    variants: [{ id: "deep-crimson", name: "Deep Crimson", hex: "#a63d40" }],
  },
  {
    id: "p04",
    slug: "lily-bouquet",
    name: "Lily Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 349,
    stock: 8,
    active: true,
    variants: [{ id: "cloud-ivory", name: "Cloud Ivory", hex: "#f2ead9" }],
  },
  {
    id: "p05",
    slug: "hand-tied-tulip-bundle",
    name: "Hand-Tied Tulip Bundle",
    category: "bouquets",
    collection: "bloom-collection",
    price: 80,
    stock: 14,
    active: true,
    variants: [
      { id: "powder-blue", name: "Powder Blue", hex: "#a9c0d6" },
      { id: "lilac", name: "Lilac", hex: "#b7a6d6" },
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f" },
      { id: "butter-yellow", name: "Butter Yellow", hex: "#e9d18a" },
      { id: "cloud-ivory", name: "Cloud Ivory", hex: "#f2ead9" },
    ],
  },
  {
    id: "p06",
    slug: "hibiscus-trio",
    name: "Hibiscus Trio",
    category: "stems",
    collection: "bloom-collection",
    price: 80,
    stock: 16,
    active: true,
    variants: [{ id: "deep-crimson", name: "Deep Crimson", hex: "#a63d40" }],
  },
  {
    id: "p07",
    slug: "mixed-lily-stems",
    name: "Mixed Lily Stems",
    category: "stems",
    collection: "bloom-collection",
    price: 120,
    stock: 12,
    active: true,
    variants: [
      { id: "powder-blue", name: "Powder Blue", hex: "#a9c0d6" },
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f" },
      { id: "deep-maroon", name: "Deep Maroon", hex: "#7c2d3a" },
      { id: "cloud-ivory", name: "Cloud Ivory", hex: "#f2ead9" },
    ],
  },
  {
    id: "p08",
    slug: "potted-bloom-no-1",
    name: "Potted Bloom No. I",
    category: "pots",
    collection: "potted",
    price: 200,
    stock: 11,
    active: true,
    variants: [
      { id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441" },
      { id: "powder-blue", name: "Powder Blue", hex: "#a9c0d6" },
    ],
  },
  {
    id: "p09",
    slug: "potted-bloom-no-2",
    name: "Potted Bloom No. II",
    category: "pots",
    collection: "potted",
    price: 229,
    stock: 9,
    active: true,
    variants: [
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f" },
      { id: "butter-yellow", name: "Butter Yellow", hex: "#e9d18a" },
    ],
  },
  {
    id: "p10",
    slug: "the-bloom-bun",
    name: "The Bloom Bun",
    category: "hair",
    collection: "wearable",
    price: 100,
    stock: 15,
    active: true,
    variants: [
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f", stock: 5 },
      { id: "powder-blue", name: "Powder Blue", hex: "#4a6da7", stock: 4 },
      { id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441", stock: 6 },
    ],
  },
  {
    id: "p11",
    slug: "the-custom-bouquet",
    name: "The Custom Bouquet",
    category: "custom",
    collection: "custom",
    price: 499,
    stock: 5,
    active: true,
    variants: [{ id: "made-to-your-theme", name: "Made to your theme", hex: "#57534a" }],
  },
]

/*
 * Pricing rules — shipping thresholds, flat rates and promo rates. The cart
 * UI derives its displayed totals from these; the checkout function derives
 * the authoritative ones from the very same numbers.
 */

export const FREE_SHIPPING_THRESHOLD = 2500

export const STANDARD_SHIPPING = 99

export const EXPRESS_SHIPPING = 199

export const PROMO_CODES: Record<string, number> = {
  GENTLE10: 0.1,
}

export type DeliveryOption = "standard" | "express"

export function shippingFor(subtotal: number, delivery: DeliveryOption): number {
  if (delivery === "express") return EXPRESS_SHIPPING
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING
}

export function discountFor(subtotal: number, promo: string | undefined): number {
  if (!promo) return 0
  const rate = PROMO_CODES[promo.toUpperCase()]
  return rate ? Math.round(subtotal * rate) : 0
}

/*
 * Order-line resolution — the single interpretation of a cart line against
 * the catalogue. Given a product id and a variant id, the unit price is the
 * variant's `price` override when set, otherwise the product price. A line
 * that does not resolve has no price and cannot be ordered.
 */

export function findCatalogueProduct(productId: string): CatalogueProduct | undefined {
  return CATALOGUE.find((p) => p.id === productId)
}

export function unitPrice(
  product: Pick<CatalogueProduct, "price" | "variants">,
  variantId: string
): number | undefined {
  const variant = product.variants.find((v) => v.id === variantId)
  return variant ? variant.price ?? product.price : undefined
}

export function unitPriceFor(productId: string, variantId: string): number | undefined {
  const product = findCatalogueProduct(productId)
  return product ? unitPrice(product, variantId) : undefined
}

export function variantStock(
  product: Pick<CatalogueProduct, "stock" | "variants">,
  variantId: string
): number | undefined {
  const variant = product.variants.find((v) => v.id === variantId)
  return variant ? variant.stock ?? product.stock : undefined
}

export function stockFor(productId: string, variantId: string): number | undefined {
  const product = findCatalogueProduct(productId)
  return product ? variantStock(product, variantId) : undefined
}
