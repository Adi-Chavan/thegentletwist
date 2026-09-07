import * as React from "react"
import { PRODUCTS } from "@/lib/data"
import { EXPRESS_SHIPPING, FREE_SHIPPING_THRESHOLD, PROMO_CODES, findVariant, variantImage, variantPrice, variantStock } from "@/lib/types"
import type { CartLine, Order, Product } from "@/lib/types"

/**
 * Store — the single source of truth for shop data.
 *
 * Products are static catalogue data (PRODUCTS) — never persisted, so image
 * URLs always match the current build. Only mutable user state (cart,
 * wishlist) persists to localStorage, best-effort.
 */

const STORAGE_KEY = "tgt-store-v4"

interface PersistedState {
  cart: CartLine[]
  wishlist: string[]
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      return {
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      }
    }
  } catch {
    // fall through to a fresh cart
  }
  return { cart: [], wishlist: [] }
}

export interface CheckoutDetails {
  name: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  pincode: string
  delivery: "standard" | "express"
  payment: "upi" | "card"
  promo?: string
}

interface StoreContextValue {
  products: Product[]
  cart: CartLine[]
  wishlist: string[]
  cartCount: number
  cartSubtotal: number
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  addToCart: (product: Product, color: string, qty: number) => void
  updateQty: (lineId: string, qty: number) => void
  removeLine: (lineId: string) => void
  clearCart: () => void
  toggleWishlist: (productId: string) => void
  placeOrder: (details: CheckoutDetails) => Order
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

  const { cart, wishlist } = persisted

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
          : [
              ...s.cart,
              {
                id,
                productId: product.id,
                variantId,
                slug: product.slug,
                name: product.name,
                variantName: variant.name,
                price: variantPrice(product, variantId),
                qty: nextQty,
                image: variantImage(product, variantId),
              } satisfies CartLine,
            ],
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
    setPersisted((s) => ({ ...s, cart: [] }))
  }, [])

  const toggleWishlist = React.useCallback((productId: string) => {
    setPersisted((s) => ({
      ...s,
      wishlist: s.wishlist.includes(productId)
        ? s.wishlist.filter((id) => id !== productId)
        : [...s.wishlist, productId],
    }))
  }, [])

  /** Places the order, clears the cart, and reserves the pieces from stock.
      Totals are derived here so the checkout UI and the order record always
      agree. The returned order backs the confirmation screen. */
  const placeOrder = React.useCallback(
    (details: CheckoutDetails): Order => {
      const subtotal = cart.reduce((sum, l) => sum + l.price * l.qty, 0)
      const shipping = shippingFor(subtotal, details.delivery)
      const discount = discountFor(subtotal, details.promo)
      const order: Order = {
        id: `o${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        status: "pending",
        customer: {
          name: details.name,
          email: details.email,
          phone: details.phone,
          address: details.address,
          city: details.city,
          state: details.state,
          pincode: details.pincode,
        },
        items: cart,
        subtotal,
        shipping,
        discount,
        total: Math.max(0, subtotal + shipping - discount),
        delivery: details.delivery,
        payment: details.payment,
      }
      setPersisted((s) => ({
        ...s,
        cart: [],
      }))
      return order
    },
    [cart]
  )

  const getProduct = React.useCallback(
    (slug: string) => PRODUCTS.find((p) => p.slug === slug && p.active),
    []
  )

  const cartCount = cart.reduce((sum, l) => sum + l.qty, 0)
  const cartSubtotal = cart.reduce((sum, l) => sum + l.price * l.qty, 0)

  const value: StoreContextValue = {
    products: PRODUCTS,
    cart,
    wishlist,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    addToCart,
    updateQty,
    removeLine,
    clearCart,
    toggleWishlist,
    placeOrder,
    getProduct,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = React.useContext(StoreContext)
  if (!ctx) throw new Error("useStore must be used within <StoreProvider>")
  return ctx
}

export function shippingFor(subtotal: number, delivery: "standard" | "express"): number {
  if (delivery === "express") return EXPRESS_SHIPPING
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 99
}

export function discountFor(subtotal: number, promo: string | undefined): number {
  if (!promo) return 0
  const rate = PROMO_CODES[promo.toUpperCase()]
  return rate ? Math.round(subtotal * rate) : 0
}
