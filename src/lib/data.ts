import { IMAGES } from "@/lib/images"
import { CATALOGUE } from "@/lib/catalogue"
import type { ProductId } from "@/lib/catalogue"
import type { BadgeId, Product, Testimonial } from "@/lib/types"

/**
 * Data — the authored storefront catalogue.
 *
 * The purchasable core (product identity, pricing, stock, variant names and
 * overrides, active) is the single source in `@/lib/catalogue` — one
 * catalogue, importable by both the browser bundle (which assembles the full
 * products from it here) and a future server-side checkout function. This
 * module authors the presentation: copy, rating context and photography,
 * keyed by product id and resolved against the catalogue at assembly —
 * keeping every piece of product data in exactly one place.
 */

export interface ProductContent {
  compareAt?: number
  badge?: BadgeId
  rating: number
  reviews: number
  madeToOrder?: boolean
  featured?: boolean
  createdAt: string
  tagline: string
  description: string
  details: string[]
  materials: string
  /** Product photography; the first frame is the card/PDP default. */
  images: string[]
  /** Photography per variant id — resolved into each variant at assembly. */
  variantImages: Record<string, string>
}

const CONTENT: Record<ProductId, ProductContent> = {
  p01: {
    badge: "bestseller",
    rating: 4.9,
    reviews: 184,
    madeToOrder: true,
    featured: true,
    createdAt: "2026-03-14",
    tagline: "One sunflower, given properly.",
    description:
      "One hand-shaped sunflower with foliage on a wrapped stem. Gift-ready, ribbon-tied. Roughly 30–35 cm tall.",
    details: [
      "One hand-shaped sunflower with foliage and fillers",
      "Wrapped stem, ribbon-tied and gift-ready",
      "Roughly 30–35 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    images: [IMAGES.bouquetSunflowerSingle, IMAGES.bouquetSunflowerSingleAlt],
    variantImages: { "sunflower-gold": IMAGES.bouquetSunflowerSingle },
  },
  p02: {
    badge: "bestseller",
    rating: 4.9,
    reviews: 142,
    madeToOrder: true,
    featured: true,
    createdAt: "2026-02-20",
    tagline: "Two suns in one bouquet.",
    description:
      "Two hand-shaped sunflowers with foliage in a hand-tied bouquet. Roughly 35–40 cm tall.",
    details: [
      "Two hand-shaped sunflowers with foliage and fillers",
      "Hand-tied wrap, gift-ready",
      "Roughly 35–40 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    images: [IMAGES.bouquetSunflowerDouble],
    variantImages: { "sunflower-gold": IMAGES.bouquetSunflowerDouble },
  },
  p03: {
    rating: 4.8,
    reviews: 117,
    madeToOrder: true,
    createdAt: "2026-04-02",
    tagline: "A dozen roses that stay.",
    description:
      "Hand-shaped roses with foliage in a classic round bouquet. Choose your tone. Roughly 30–35 cm tall.",
    details: [
      "Hand-shaped roses with foliage and fillers",
      "Classic round hand-tied wrap",
      "Roughly 30–35 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    images: [IMAGES.bouquetRose],
    variantImages: { "deep-crimson": IMAGES.bouquetRose },
  },
  p04: {
    badge: "new",
    rating: 4.8,
    reviews: 63,
    madeToOrder: true,
    createdAt: "2026-05-18",
    tagline: "Lilies with curled sepals.",
    description:
      "Hand-shaped trumpet lilies with curled sepals in a vertical bouquet. Choose your palette. Roughly 35–40 cm tall.",
    details: [
      "Hand-shaped lilies with curled sepals and stamens",
      "Airy vertical hand-tied wrap",
      "Roughly 35–40 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    images: [IMAGES.bouquetLili],
    variantImages: { "cloud-ivory": IMAGES.bouquetLili },
  },
  p05: {
    badge: "new",
    rating: 4.9,
    reviews: 96,
    madeToOrder: true,
    featured: true,
    createdAt: "2026-01-28",
    tagline: "Pastel tulips, shaped by hand.",
    description:
      "A loose bundle of hand-shaped tulips in mixed pastels. Roughly 30 cm tall.",
    details: [
      "Bundle of hand-shaped tulips in mixed pastels",
      "Loose hand-tied bundle, ready to arrange",
      "Roughly 30 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape.",
    images: [IMAGES.tulips],
    variantImages: {
      "powder-blue": IMAGES.tulips,
      lilac: IMAGES.tulips,
      "rose-blush": IMAGES.tulips,
      "butter-yellow": IMAGES.tulips,
      "cloud-ivory": IMAGES.tulips,
    },
  },
  p06: {
    rating: 4.8,
    reviews: 74,
    createdAt: "2026-03-30",
    tagline: "Three hibiscus, one basket.",
    description:
      "Three hand-shaped hibiscus blooms in a woven basket. Bloom diameter approx. 7–8 cm.",
    details: [
      "Three hand-shaped hibiscus with leaves",
      "Set in a woven natural basket",
      "Bloom diameter approx. 7–8 cm",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, set in a woven basket.",
    images: [IMAGES.hibiscus],
    variantImages: { "deep-crimson": IMAGES.hibiscus },
  },
  p07: {
    rating: 4.7,
    reviews: 52,
    createdAt: "2026-05-02",
    tagline: "Four lily stems, vase-ready.",
    description:
      "Four hand-shaped lily stems with wrapped stems. Vase-ready, roughly 30–35 cm tall.",
    details: [
      "Set of four hand-shaped lily stems",
      "Wrapped stems, vase-ready",
      "Roughly 30–35 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape.",
    images: [IMAGES.lilies],
    variantImages: {
      "powder-blue": IMAGES.lilies,
      "rose-blush": IMAGES.lilies,
      "deep-maroon": IMAGES.lilies,
      "cloud-ivory": IMAGES.lilies,
    },
  },
  p08: {
    rating: 4.8,
    reviews: 68,
    madeToOrder: true,
    featured: true,
    createdAt: "2026-04-11",
    tagline: "A small garden that stays.",
    description:
      "Hand-shaped blooms arranged in a pot with mossy greens. Pot approx. 8–10 cm tall.",
    details: [
      "Hand-shaped blooms arranged in a pot",
      "Mossy greens and wrapped-stem planting",
      "Pot approx. 8–10 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, arranged in a finished pot.",
    images: [IMAGES.potOne, IMAGES.potOneAlt],
    variantImages: {
      "sunflower-gold": IMAGES.potOne,
      "powder-blue": IMAGES.potOneAlt,
    },
  },
  p09: {
    badge: "new",
    rating: 4.7,
    reviews: 41,
    madeToOrder: true,
    createdAt: "2026-05-25",
    tagline: "A desk companion in bloom.",
    description:
      "Softer-toned hand-shaped blooms arranged in a pot with fuller greens. Pot approx. 8–10 cm tall.",
    details: [
      "Hand-shaped blooms arranged in a pot",
      "Fuller foliage, softer palette",
      "Pot approx. 8–10 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, arranged in a finished pot.",
    images: [IMAGES.potTwo, IMAGES.potTwoAlt],
    variantImages: {
      "rose-blush": IMAGES.potTwo,
      "butter-yellow": IMAGES.potTwoAlt,
    },
  },
  p10: {
    rating: 4.8,
    reviews: 87,
    createdAt: "2026-02-08",
    tagline: "Floral art, worn.",
    description:
      "Small hand-shaped blooms on gentle hair grips. Light, made for buns and braids.",
    details: [
      "Set of small hand-shaped blooms on hair grips",
      "Feather-light, gentle on hair",
      "Made to gather into buns and braids",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished on gentle hair grips.",
    images: [IMAGES.hairBun, IMAGES.hairBunAlt, IMAGES.hairBunTwo],
    variantImages: {
      "rose-blush": IMAGES.hairBun,
      "powder-blue": IMAGES.hairBunAlt,
      "sunflower-gold": IMAGES.hairBunTwo,
    },
  },
  p11: {
    badge: "limited",
    rating: 5.0,
    reviews: 28,
    madeToOrder: true,
    createdAt: "2026-05-30",
    tagline: "Made once, only for you.",
    description:
      "A themed bouquet designed to your brief. Shaped once, never repeated. Commissions open seasonally.",
    details: [
      "Themed bouquet designed around your brief",
      "Shaped stem by stem — one piece, never repeated",
      "Commissions open seasonally; queue is small",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and ribbon.",
    images: [IMAGES.bouquetSpiderman],
    variantImages: { "made-to-your-theme": IMAGES.bouquetSpiderman },
  },
}

export const PRODUCTS: Product[] = CATALOGUE.map((core) => {
  const content = CONTENT[core.id]
  if (!content) {
    throw new Error(`No content authored for catalogue product ${core.id}`)
  }
  return {
    ...core,
    ...content,
    compareAt: Math.round(core.price / 0.6),
    variants: core.variants.map((variant) => {
      const image = content.variantImages[variant.id]
      if (!image) {
        throw new Error(`No image authored for variant ${core.id}/${variant.id}`)
      }
      return { ...variant, image }
    }),
  }
})

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "Wrapped like a gift from another decade. A year on and it still stops guests mid-sentence.",
    name: "Ananya Deshpande",
    city: "Pune",
    piece: "Single Sunflower Bouquet",
  },
  {
    quote:
      "My mother has sent three photographs of it. In one week.",
    name: "Rohan Iyer",
    city: "Bengaluru",
    piece: "Hand-Tied Tulip Bundle",
  },
  {
    quote:
      "You can feel the hours in every petal. It quietly outshines the real orchids next to it.",
    name: "Sarah Mathews",
    city: "Kochi",
    piece: "Hibiscus Trio",
  },
  {
    quote:
      "My default gift now. Nobody says thank you this quietly and means it this loudly.",
    name: "Kabir Malhotra",
    city: "New Delhi",
    piece: "The Custom Bouquet",
  },
]

export const CRAFT_STEPS = [
  {
    number: "01",
    title: "Chosen by colour",
    text: "Each stem is chosen by hand for tone and texture.",
  },
  {
    number: "02",
    title: "Shaped by hand",
    text: "Every petal is bent and wrapped into shape. No moulds, no machines.",
  },
  {
    number: "03",
    title: "Arranged with patience",
    text: "Blooms are gathered and proportioned until the arrangement holds its balance.",
  },
  {
    number: "04",
    title: "Wrapped",
    text: "Wrapped in tissue and twine. No plastic.",
  },
]

/** The Our Craft storytelling sequence — simple stems to finished floral art. */
export const CRAFT_SEQUENCE: { id: string; image: string; caption: string; note: string }[] = [
  { id: "c1", image: IMAGES.tulips, caption: "A bundle of stems", note: "Chosen for colour" },
  { id: "c2", image: IMAGES.hibiscus, caption: "Petals, pinched", note: "Shaped by hand" },
  { id: "c3", image: IMAGES.lilies, caption: "Finished stems", note: "Wrapped and vase-ready" },
  { id: "c4", image: IMAGES.bouquetSunflowerSingle, caption: "Gathered into bouquets", note: "Hand-tied and gift-ready" },
  { id: "c5", image: IMAGES.potOne, caption: "Potted and kept", note: "For sills and desks" },
]
