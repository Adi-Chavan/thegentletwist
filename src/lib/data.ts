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
  care: string[]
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
      "A single sunflower head, shaped petal by petal from chenille stems and set on a wrapped stem with leaves — gathered with fillers and greens into a small, considered bouquet. It arrives ready to gift, ribbon tied.",
    details: [
      "One hand-shaped sunflower with foliage and fillers",
      "Wrapped stem, ribbon-tied and gift-ready",
      "Roughly 30–35 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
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
    tagline: "Two suns, gathered into one armful.",
    description:
      "Two full sunflower heads, each petal shaped and set by hand, arranged with leaves and fillers into a generous hand-tied bouquet. A statement piece for desks, entryways and people who are hard to buy for.",
    details: [
      "Two hand-shaped sunflowers with foliage and fillers",
      "Hand-tied wrap, gift-ready",
      "Roughly 35–40 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
    images: [IMAGES.bouquetSunflowerDouble],
    variantImages: { "sunflower-gold": IMAGES.bouquetSunflowerDouble },
  },
  p03: {
    rating: 4.8,
    reviews: 117,
    madeToOrder: true,
    createdAt: "2026-04-02",
    tagline: "A dozen quiet roses. None of them wilt.",
    description:
      "Roses formed a swirl at a time, each bloom coaxed into shape before the next begins, then gathered with greens into a classic round bouquet. Choose the tone; we shape the rest.",
    details: [
      "Hand-shaped roses with foliage and fillers",
      "Classic round hand-tied wrap",
      "Roughly 30–35 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
    images: [IMAGES.bouquetRose],
    variantImages: { "deep-crimson": IMAGES.bouquetRose },
  },
  p04: {
    badge: "new",
    rating: 4.8,
    reviews: 63,
    madeToOrder: true,
    createdAt: "2026-05-18",
    tagline: "Lilies with their sepals still curled.",
    description:
      "Trumpet lilies with curled sepals and long stamens, shaped petal by petal and gathered into an airy, vertical bouquet. Made in the palette of your room — blues, lilacs, maroons or ivory.",
    details: [
      "Hand-shaped lilies with curled sepals and stamens",
      "Airy vertical hand-tied wrap",
      "Roughly 35–40 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and cotton ribbon.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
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
    tagline: "A painter's palette of tulips, shaped by hand.",
    description:
      "A loose bundle of tulips — each cup shaped from a single stem, each petal pinched by hand — gathered in mixed pastels: blues, lilacs, pinks, creams and yellows. The bundle that started half the studio's commissions.",
    details: [
      "Bundle of hand-shaped tulips in mixed pastels",
      "Loose hand-tied bundle, ready to arrange",
      "Roughly 30 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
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
    tagline: "Three hibiscus, resting in a woven basket.",
    description:
      "Three full hibiscus blooms with notched petals and long tipped stamens, shaped one at a time and set in a small woven basket with hand-cut leaves. A window-sill piece that never needs watering.",
    details: [
      "Three hand-shaped hibiscus with leaves",
      "Set in a woven natural basket",
      "Bloom diameter approx. 7–8 cm",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, set in a woven basket.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
    images: [IMAGES.hibiscus],
    variantImages: { "deep-crimson": IMAGES.hibiscus },
  },
  p07: {
    rating: 4.7,
    reviews: 52,
    createdAt: "2026-05-02",
    tagline: "Four lily stems for your own vase.",
    description:
      "Individual lily stems — trumpet petals, curled sepals, long stamens — shaped by hand and finished with wrapped stems, ready to stand in a vase of your own or tuck into a bouquet.",
    details: [
      "Set of four hand-shaped lily stems",
      "Wrapped stems, vase-ready",
      "Roughly 30–35 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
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
    tagline: "A small garden that never needs watering.",
    description:
      "A cluster of hand-shaped blooms set into a pot with mossy greens — a permanent little garden for desks, sills and shelves. Each pot is arranged to be viewed from every side.",
    details: [
      "Hand-shaped blooms arranged in a pot",
      "Mossy greens and wrapped-stem planting",
      "Pot approx. 8–10 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, arranged in a finished pot.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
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
    tagline: "The desk companion, in bloom all year.",
    description:
      "A second arrangement in the pot series — softer tones, fuller greens — built to sit beside a keyboard or a bedside lamp and quietly out-bloom everything near it.",
    details: [
      "Hand-shaped blooms arranged in a pot",
      "Fuller foliage, softer palette",
      "Pot approx. 8–10 cm tall",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, arranged in a finished pot.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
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
      "A set of small hand-shaped blooms on gentle grips, made to gather into a bun or braid. Light enough to forget, vivid enough to be the compliment you hear all evening.",
    details: [
      "Set of small hand-shaped blooms on hair grips",
      "Feather-light, gentle on hair",
      "Made to gather into buns and braids",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished on gentle hair grips.",
    care: ["Keep dry", "Store flat in the pouch provided", "Reshape petals softly if bent"],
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
    tagline: "Themed, personal, and made only once.",
    description:
      "A bouquet imagined with you — themed to a character, a team, a story or a palette — then shaped stem by stem until it exists exactly once. Bring the brief; the studio brings the patience. Commissions open at the start of each season, and the queue is deliberately small.",
    details: [
      "Themed bouquet designed around your brief",
      "Shaped stem by stem — one piece, never repeated",
      "Commissions open seasonally; queue is small",
    ],
    materials: "Chenille stems (pipe cleaners) shaped over wire cores, finished with floral tape and ribbon.",
    care: ["Dust gently with a soft, dry brush", "Keep away from water and direct sun", "Reshape petals softly if bent"],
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
      "The single sunflower arrived wrapped like a gift from another decade. A year on the shelf and it still stops guests mid-sentence.",
    name: "Ananya Deshpande",
    city: "Pune",
    piece: "Single Sunflower Bouquet",
  },
  {
    quote:
      "I ordered the tulip bundle for my mother's desk. She has since sent me three photographs of it. Three. In one week.",
    name: "Rohan Iyer",
    city: "Bengaluru",
    piece: "Hand-Tied Tulip Bundle",
  },
  {
    quote:
      "You can feel the hours in every petal. The hibiscus trio sits by my window and quietly outshines the real orchids next to it.",
    name: "Sarah Mathews",
    city: "Kochi",
    piece: "Hibiscus Trio",
  },
  {
    quote:
      "Ordering the custom bouquet has become my default gift. Nobody has ever said thank you this quietly and meant it this loudly.",
    name: "Kabir Malhotra",
    city: "New Delhi",
    piece: "The Custom Bouquet",
  },
]

export const CRAFT_STEPS = [
  {
    number: "01",
    title: "Chosen by colour",
    text: "Chenille stems arrive in a painter's palette. Each stem is chosen by hand for tone and texture before a single petal is shaped.",
  },
  {
    number: "02",
    title: "Shaped by hand",
    text: "Every petal, leaf and stem is bent, wrapped and coaxed into shape by hand — no moulds, no machines, no two blooms alike.",
  },
  {
    number: "03",
    title: "Arranged with patience",
    text: "Blooms are gathered one stem at a time, proportioned and re-proportioned, until the arrangement holds its own quiet balance.",
  },
  {
    number: "04",
    title: "Wrapped with care",
    text: "Finished pieces are wrapped in tissue, tied with twine and sent with the maker's initials on the card. No plastic, ever.",
  },
]

/** The Our Craft storytelling sequence — simple stems to finished floral art. */
export const CRAFT_SEQUENCE: { id: string; image: string; caption: string; note: string }[] = [
  { id: "c1", image: IMAGES.tulips, caption: "It begins with a bundle", note: "Plain chenille stems, chosen for colour" },
  { id: "c2", image: IMAGES.hibiscus, caption: "Petals, pinched one by one", note: "Every bloom shaped entirely by hand" },
  { id: "c3", image: IMAGES.lilies, caption: "Stems, finished and freed", note: "Wrapped, proportioned, vase-ready" },
  { id: "c4", image: IMAGES.bouquetSunflowerSingle, caption: "Gathered into bouquets", note: "Hand-tied, ribboned, gift-ready" },
  { id: "c5", image: IMAGES.potOne, caption: "Potted, and kept", note: "Small gardens for sills and desks" },
]
