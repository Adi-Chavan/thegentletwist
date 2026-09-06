import type { ArtConfig } from "@/components/art/ProductArt"

export type CategoryId = "apparel" | "home" | "bags" | "accessories" | "little-ones"

export type CollectionId = "meadow" | "terracotta" | "heirloom" | "gifting"

export type BadgeId = "bestseller" | "new" | "limited"

export interface ProductColor {
  name: string
  hex: string
}

export interface Product {
  id: string
  slug: string
  name: string
  category: CategoryId
  collection: CollectionId
  price: number
  compareAt?: number
  badge?: BadgeId
  rating: number
  reviews: number
  stock: number
  madeToOrder?: boolean
  colors: ProductColor[]
  sizes?: string[]
  tagline: string
  description: string
  details: string[]
  materials: string
  care: string[]
  art: ArtConfig
  featured?: boolean
  active: boolean
  createdAt: string
}

export interface Category {
  id: CategoryId
  name: string
  blurb: string
}

export interface Collection {
  id: CollectionId
  name: string
  eyebrow: string
  blurb: string
  art: ArtConfig
}

export interface CartLine {
  id: string
  productId: string
  slug: string
  name: string
  price: number
  color: string
  size?: string
  qty: number
  art: ArtConfig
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
  { id: "apparel", name: "Apparel", blurb: "Cardigans, pullovers and layers" },
  { id: "home", name: "Home", blurb: "Throws, cushions and quiet details" },
  { id: "bags", name: "Bags & Baskets", blurb: "Everyday carry, softly structured" },
  { id: "accessories", name: "Accessories", blurb: "Finishing touches, made by hand" },
  { id: "little-ones", name: "Little Ones", blurb: "Keepsakes for the smallest people" },
]

export const COLLECTIONS: Collection[] = [
  {
    id: "meadow",
    name: "The Meadow Edit",
    eyebrow: "Collection 01",
    blurb: "Sage, oat and morning light — soft layers for slow weekdays.",
    art: { pattern: "mesh", motif: "cardigan", bg: "sage", tone: "oat", detail: "cream" },
  },
  {
    id: "terracotta",
    name: "Terracotta Hour",
    eyebrow: "Collection 02",
    blurb: "Warm clay tones stitched for golden evenings and long dinners.",
    art: { pattern: "ripple", motif: "throw", bg: "clay", tone: "wheat", detail: "sand" },
  },
  {
    id: "heirloom",
    name: "Heirloom Whites",
    eyebrow: "Collection 03",
    blurb: "Ivory on ivory — pieces quiet enough to become family heirlooms.",
    art: { pattern: "granny", motif: "cushion", bg: "cream", tone: "oat", detail: "sand" },
  },
  {
    id: "gifting",
    name: "The Gifting Suite",
    eyebrow: "Collection 04",
    blurb: "Small wonders, wrapped in cloth and tied with twine.",
    art: { pattern: "bobble", motif: "gift", bg: "blush", tone: "wheat", detail: "cream" },
  },
]

export const BADGE_LABELS: Record<BadgeId, string> = {
  bestseller: "Bestseller",
  new: "New In",
  limited: "Limited",
}

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name])) as Record<CategoryId, string>

export const COLLECTION_LABELS = Object.fromEntries(COLLECTIONS.map((c) => [c.id, c.name])) as Record<CollectionId, string>

export const FREE_SHIPPING_THRESHOLD = 2500
export const EXPRESS_SHIPPING = 199
export const PROMO_CODES: Record<string, number> = { GENTLE10: 0.1 }
