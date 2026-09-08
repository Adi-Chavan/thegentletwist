import * as React from "react"
import { PRODUCTS } from "@/lib/data"
import { PROMO_CODES, discountFor, shippingFor } from "@/lib/catalogue"
import { findVariant, variantImage, variantPrice, variantStock } from "@/lib/types"
import type { CartLine, Product, ProductVariant } from "@/lib/types"

/**
 * Store — the single source of truth for shop data.
 *
 * Products are static catalogue data (PRODUCTS) — never persisted, so image
 * URLs always match the current build. Only mutable user state (cart,
 * wishlist) persists to localStorage, best-effort.
 *
 * Cart lines are identity only — product id, variant id and quantity. Prices,
 * names and photography always resolve from the catalogue (`resolveLine`), so
 * a persisted line can never carry a client-provided price into the totals;
 * the checkout function derives the authoritative ones from the same catalogue.
 */

const STORAGE_KEY = "tgt-store-v5"

interface PersistedState {
  cart: CartLine[]
  wishlist: string[]
  /** The applied promo code, normalized — only known codes persist. */
  promo?: string
}

/** Re-resolves a persisted line into its stored shape — dropping lines the
    catalogue no longer lists (unknown product or variant) or has stocked out. */
function normalizeLine(line: CartLine): CartLine[] {
  if (!resolveLine(line)) return []
  return [{ id: line.id, productId: line.productId, variantId: line.variantId, qty: line.qty }]
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      const promo =
        typeof parsed.promo === "string" && PROMO_CODES[parsed.promo.toUpperCase()] !== undefined
          ? parsed.promo.toUpperCase()
          : undefined
      return {
        /* Resolve each persisted line against the catalogue on load — a line
           the catalogue no longer lists or stocks is dropped, so the cart and
           the checkout function always agree on what is purchasable. */
        cart: Array.isArray(parsed.cart) ? parsed.cart.flatMap(normalizeLine) : [],
        wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
        promo,
      }
    }
  } catch {
    // fall through to a fresh cart
  }
  return { cart: [], wishlist: [] }
}

/** A cart line resolved against the catalogue — everything the cart UI
    renders, derived from catalogue data rather than the persisted line. */
export interface CartLineView {
  line: CartLine
  product: Product
  variant: ProductVariant
  slug: string
  name: string
  variantName: string
  image: string
  /** Unit price resolved from the catalogue — never from the line itself. */
  unitPrice: number
}

/** Resolves a cart line against the catalogue — unit price, names and
    photography come from catalogue data, never from the line itself. Returns
    undefined when the line does not resolve (unknown product or variant),
    which marks it unpurchasable. */
export function resolveLine(line: CartLine): CartLineView | undefined {
  const product = PRODUCTS.find((p) => p.id === line.productId)
  const variant = product ? findVariant(product, line.variantId) : undefined
  if (!product || !variant) return undefined
  return {
    line,
    product,
    variant,
    slug: product.slug,
    name: product.name,
    variantName: variant.name,
    image: variantImage(product, line.variantId),
    unitPrice: variantPrice(product, line.variantId),
  }
}

interface StoreContextValue {
  products: Product[]
  cart: CartLine[]
  wishlist: string[]
  /** The applied promo code, if any — shared by the cart and checkout. */
  promo: string | undefined
  cartCount: number
  cartSubtotal: number
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  addToCart: (product: Product, color: string, qty: number) => void
  updateQty: (lineId: string, qty: number) => void
  removeLine: (lineId: string) => void
  clearCart: () => void
  /** Applies a promo code (normalized); reports whether it was valid. */
  applyPromo: (code: string) => boolean
  removePromo: () => void
  toggleWishlist: (productId: string) => void
  getProduct: (slug: string) => Product | undefined
}

const StoreContext = React.createContext<StoreContextValue | null>(null)

/** Line identity — one line per product variant; the same piece in a
    different variant is a separate line, the same variant merges qty. */
const lineIdFor = (productId: string, variantId: string) => `${productId}::${variantId}`

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = React.useState<PersistedState>(loadState)
  const [cartOpen, setCartOpen] = React.useState(false)

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
    } catch {
      // storage full/unavailable — persistence is best-effort
    }
  }, [persisted])

  const { cart, wishlist, promo } = persisted

  /** Adds a variant to the cart (merging lines, capped at variant stock).
      Opening the cart drawer is the caller's decision — the PDP plays its
      added-confirmation first, then opens the drawer. */
  const addToCart = React.useCallback((product: Product, variantId: string, qty: number) => {
    const variant = findVariant(product, variantId)
    if (!variant) return
    const stock = variantStock(product, variantId)
    if (stock <= 0) return
    setPersisted((s) => {
      const id = lineIdFor(product.id, variantId)
      const existing = s.cart.find((l) => l.id === id)
      const nextQty = Math.min((existing?.qty ?? 0) + Math.max(1, qty), stock)
      return {
        ...s,
        cart: existing
          ? s.cart.map((l) => (l.id === id ? { ...l, qty: nextQty } : l))
          : [...s.cart, { id, productId: product.id, variantId, qty: nextQty } satisfies CartLine],
      }
    })
  }, [])

  const updateQty = React.useCallback((lineId: string, qty: number) => {
    setPersisted((s) => {
      const line = s.cart.find((l) => l.id === lineId)
      const product = PRODUCTS.find((p) => p.id === line?.productId)
      /* Cap at this variant's available stock; qty <= 0 removes the line. */
      const stock = product && line ? variantStock(product, line.variantId) : 0
      const capped = stock > 0 ? Math.min(qty, stock) : qty
      return {
        ...s,
        cart:
          capped <= 0
            ? s.cart.filter((l) => l.id !== lineId)
            : s.cart.map((l) => (l.id === lineId ? { ...l, qty: capped } : l)),
      }
    })
  }, [])

  const removeLine = React.useCallback((lineId: string) => {
    setPersisted((s) => ({ ...s, cart: s.cart.filter((l) => l.id !== lineId) }))
  }, [])

  const clearCart = React.useCallback(() => {
    setPersisted((s) => ({ ...s, cart: [], promo: undefined }))
  }, [])

  /** Applies a promo code — normalized and validated against the catalogue's
      known codes; reports validity so the cart UI can message the customer. */
  const applyPromo = React.useCallback((code: string): boolean => {
    const normalized = code.trim().toUpperCase()
    if (PROMO_CODES[normalized] === undefined) return false
    setPersisted((s) => ({ ...s, promo: normalized }))
    return true
  }, [])

  const removePromo = React.useCallback(() => {
    setPersisted((s) => ({ ...s, promo: undefined }))
  }, [])

  const toggleWishlist = React.useCallback((productId: string) => {
    setPersisted((s) => ({
      ...s,
      wishlist: s.wishlist.includes(productId)
        ? s.wishlist.filter((id) => id !== productId)
        : [...s.wishlist, productId],
    }))
  }, [])

  const getProduct = React.useCallback(
    (slug: string) => PRODUCTS.find((p) => p.slug === slug && p.active),
    []
  )

  const cartCount = cart.reduce((sum, l) => sum + l.qty, 0)
  const cartSubtotal = cart.reduce((sum, line) => {
    const view = resolveLine(line)
    return view ? sum + view.unitPrice * line.qty : sum
  }, 0)

  const value: StoreContextValue = {
    products: PRODUCTS,
    cart,
    wishlist,
    promo,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    addToCart,
    updateQty,
    removeLine,
    clearCart,
    applyPromo,
    removePromo,
    toggleWishlist,
    getProduct,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = React.useContext(StoreContext)
  if (!ctx) throw new Error("useStore must be used within <StoreProvider>")
  return ctx
}

/* Shipping + promo pricing rules — the single source lives in
   `@/lib/catalogue`; the cart UI derives its displayed totals from the very
   same rules the checkout function will. */
export { discountFor, shippingFor }
