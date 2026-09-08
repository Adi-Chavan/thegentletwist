import { IMAGES } from "@/lib/images"
import type { CatalogueProduct, CatalogueVariant, CategoryId, CollectionId } from "@/lib/catalogue"

/**
 * Types — the shared domain vocabulary.
 *
 * The purchasable core (product identity, pricing, stock, variant names and
 * overrides, active) is the single source in `@/lib/catalogue` — importable
 * by any runtime, so a future checkout function validates order lines against
 * the very same numbers the storefront displays. This module extends that
 * core with the storefront presentation types (photography, copy) and the
 * shop state types.
 */

export type { CategoryId, CollectionId, DeliveryOption, ProductId } from "@/lib/catalogue"

export type BadgeId = "bestseller" | "new" | "limited"

/**
 * A purchasable configuration of a product — one palette, one photo, one
 * queue. Variants let the same product carry distinct colourways, each with
 * its own photography, price override and stock.
 */
export interface ProductVariant extends CatalogueVariant {
  /** Photography for this specific variant. */
  image: string
}

export interface Product extends CatalogueProduct {
  compareAt?: number
  badge?: BadgeId
  rating: number
  reviews: number
  madeToOrder?: boolean
  tagline: string
  description: string
  details: string[]
  materials: string
  care: string[]
  images: string[]
  featured?: boolean
  createdAt: string
  /** Storefront variants — catalogue variants with resolved photography. */
  variants: ProductVariant[]
}

export interface Category {
  id: CategoryId
  name: string
  blurb: string
  image: string
}

export interface Collection {
  id: CollectionId
  name: string
  eyebrow: string
  blurb: string
  image: string
}

export interface CartLine {
  /** Stable line id — one line per product variant. */
  id: string
  /** Catalogue identity — the product this line buys. */
  productId: string
  /** Which variant of the product this line holds. */
  variantId: string
  qty: number
}

export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled"

export interface Order {
  id: string
  createdAt: string
  status: OrderStatus
  customer: {
    name: string
    email: string
    phone: string
    address: string
    city: string
    state: string
    pincode: string
  }
  items: CartLine[]
  subtotal: number
  shipping: number
  discount: number
  total: number
  delivery: "standard" | "express"
  payment: "upi" | "card"
}

export interface Testimonial {
  quote: string
  name: string
  city: string
  piece: string
}

export const CATEGORIES: Category[] = [
  {
    id: "bouquets",
    name: "Bouquets & Arrangements",
    blurb: "Hand-tied gatherings of ever-blooming stems",
    image: IMAGES.bouquetSunflowerDouble,
  },
  {
    id: "stems",
    name: "Individual Blooms",
    blurb: "Single stems, shaped petal by petal",
    image: IMAGES.tulips,
  },
  {
    id: "pots",
    name: "Flower Pots & Desk Decor",
    blurb: "Little gardens for desks, sills and shelves",
    image: IMAGES.potOne,
  },
  {
    id: "hair",
    name: "Hair Accessories",
    blurb: "Blooms made to be worn",
    image: IMAGES.hairBun,
  },
  {
    id: "custom",
    name: "Custom Creations",
    blurb: "Themed bouquets, made only for you",
    image: IMAGES.bouquetSpiderman,
  },
]

export const COLLECTIONS: Collection[] = [
  {
    id: "bouquet-collection",
    name: "The Bouquet Collection",
    eyebrow: "Collection 01",
    blurb: "Hand-tied bouquets gathered to be given — sunflowers, roses and lilies that never fade.",
    image: IMAGES.bouquetSunflowerSingle,
  },
  {
    id: "bloom-collection",
    name: "The Bloom Collection",
    eyebrow: "Collection 02",
    blurb: "Individual stems in a painter's palette — tulips, hibiscus and lilies, each shaped by hand.",
    image: IMAGES.lilies,
  },
  {
    id: "potted",
    name: "Potted Blooms",
    eyebrow: "Collection 03",
    blurb: "Quiet little gardens in pots — a permanent windowsill spring for desks and doorways.",
    image: IMAGES.potTwo,
  },
  {
    id: "wearable",
    name: "Wearable Blooms",
    eyebrow: "Collection 04",
    blurb: "Floral art for your hair — buns and pins crowned with hand-shaped petals.",
    image: IMAGES.hairBunAlt,
  },
  {
    id: "custom",
    name: "Custom Creations",
    eyebrow: "Collection 05",
    blurb: "Themed bouquets and one-off pieces, imagined with you and made only for you.",
    image: IMAGES.bouquetSpiderman,
  },
]

export const BADGE_LABELS: Record<BadgeId, string> = {
  bestseller: "Bestseller",
  new: "New In",
  limited: "Limited",
}

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name])) as Record<CategoryId, string>

/* Shipping + promo rules — the single source lives in `@/lib/catalogue`. */
export { EXPRESS_SHIPPING, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING, PROMO_CODES } from "@/lib/catalogue"

/* ------------------------------------------------------------------ */
/* Variant resolution — single source of truth for per-variant         */
/* price, stock and photography, with graceful product-level fallbacks */
/* ------------------------------------------------------------------ */

export function findVariant(product: Product, variantId: string): ProductVariant | undefined {
  return product.variants.find((v) => v.id === variantId)
}

export function variantPrice(product: Product, variantId: string): number {
  return findVariant(product, variantId)?.price ?? product.price
}

export function variantStock(product: Product, variantId: string): number {
  return findVariant(product, variantId)?.stock ?? product.stock
}

export function variantImage(product: Product, variantId: string): string {
  return findVariant(product, variantId)?.image ?? product.images[0]
}

/* ------------------------------------------------------------------ */
/* Product media map — the PDP gallery as one derived structure        */
/* ------------------------------------------------------------------ */

export interface ProductMedia {
  src: string
  /** The variant this shot represents; null for untagged detail shots. */
  variantId: string | null
}

/**
 * Derives the gallery from the product's photography and variants.
 *
 * Product images keep their catalog order; each variant's lead photo then
 * claims (or joins) a slot and tags it with the variant id — first variant
 * wins when several share one photo. The result is a single mapping that
 * binds gallery and swatches in both directions: selecting a tagged slot
 * selects that variant, selecting a variant focuses its slot, and untagged
 * detail shots never clobber the current selection.
 */
export function productMedia(product: Product): ProductMedia[] {
  const slotOf = new Map<string, number>()
  const media: ProductMedia[] = []

  const slotFor = (src: string): number => {
    const existing = slotOf.get(src)
    if (existing !== undefined) return existing
    slotOf.set(src, media.length)
    media.push({ src, variantId: null })
    return media.length - 1
  }

  for (const src of product.images) slotFor(src)
  for (const v of product.variants) {
    if (!v.image) continue
    const slot = slotFor(v.image)
    if (media[slot].variantId === null) media[slot].variantId = v.id
  }
  return media
}
