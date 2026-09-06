import * as React from "react"
import { PRODUCTS, seedOrders } from "@/lib/data"
import { EXPRESS_SHIPPING, FREE_SHIPPING_THRESHOLD, PROMO_CODES } from "@/lib/types"
import type { CartLine, Order, OrderStatus, Product } from "@/lib/types"

const STORAGE_KEY = "tgt-store-v1"
const ADMIN_KEY = "tgt-admin-session"

interface PersistedState {
  products: Product[]
  orders: Order[]
  cart: CartLine[]
  wishlist: string[]
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        return parsed
      }
    }
  } catch {
    // fall through to seed
  }
  return {
    products: PRODUCTS,
    orders: seedOrders(),
    cart: [],
    wishlist: [],
  }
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
  orders: Order[]
  cart: CartLine[]
  wishlist: string[]
  cartCount: number
  cartSubtotal: number
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  adminAuthed: boolean
  setAdminAuthed: (v: boolean) => void
  addToCart: (product: Product, color: string, size: string | undefined, qty: number) => void
  updateQty: (lineId: string, qty: number) => void
  removeLine: (lineId: string) => void
  clearCart: () => void
  toggleWishlist: (productId: string) => void
  placeOrder: (details: CheckoutDetails, shipping: number, discount: number) => Order
  getProduct: (slug: string) => Product | undefined
  adminUpsertProduct: (product: Product) => void
  adminDeleteProduct: (id: string) => void
  adminSetStock: (id: string, stock: number) => void
  adminToggleActive: (id: string) => void
  adminUpdateOrderStatus: (id: string, status: OrderStatus) => void
  resetDemoData: () => void
}

const StoreContext = React.createContext<StoreContextValue | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<PersistedState>(loadState)
  const [cartOpen, setCartOpen] = React.useState(false)
  const [adminAuthed, setAdminAuthedState] = React.useState(
    () => window.localStorage.getItem(ADMIN_KEY) === "1"
  )

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage full/unavailable — MVP persists best-effort
    }
  }, [state])

  const setAdminAuthed = React.useCallback((v: boolean) => {
    setAdminAuthedState(v)
    if (v) window.localStorage.setItem(ADMIN_KEY, "1")
    else window.localStorage.removeItem(ADMIN_KEY)
  }, [])

  const addToCart = React.useCallback(
    (product: Product, color: string, size: string | undefined, qty: number) => {
      setState((s) => {
        const lineId = `${product.id}::${color}::${size ?? "-"}`
        const existing = s.cart.find((l) => l.id === lineId)
        const cart = existing
          ? s.cart.map((l) => (l.id === lineId ? { ...l, qty: Math.min(l.qty + qty, 99) } : l))
          : [
              ...s.cart,
              {
                id: lineId,
                productId: product.id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                color,
                size,
                qty,
                art: product.art,
              } satisfies CartLine,
            ]
        return { ...s, cart }
      })
      setCartOpen(true)
    },
    []
  )

  const updateQty = React.useCallback((lineId: string, qty: number) => {
    setState((s) => ({
      ...s,
      cart:
        qty <= 0
          ? s.cart.filter((l) => l.id !== lineId)
          : s.cart.map((l) => (l.id === lineId ? { ...l, qty: Math.min(qty, 99) } : l)),
    }))
  }, [])

  const removeLine = React.useCallback((lineId: string) => {
    setState((s) => ({ ...s, cart: s.cart.filter((l) => l.id !== lineId) }))
  }, [])

  const clearCart = React.useCallback(() => {
    setState((s) => ({ ...s, cart: [] }))
  }, [])

  const toggleWishlist = React.useCallback((productId: string) => {
    setState((s) => ({
      ...s,
      wishlist: s.wishlist.includes(productId)
        ? s.wishlist.filter((id) => id !== productId)
        : [...s.wishlist, productId],
    }))
  }, [])

  const placeOrder = React.useCallback(
    (details: CheckoutDetails, shipping: number, discount: number) => {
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
        items: state.cart,
        subtotal: state.cart.reduce((sum, l) => sum + l.price * l.qty, 0),
        shipping,
        discount,
        total:
          state.cart.reduce((sum, l) => sum + l.price * l.qty, 0) +
          shipping -
          discount,
        delivery: details.delivery,
        payment: details.payment,
      }
      setState((s) => ({
        ...s,
        orders: [order, ...s.orders],
        cart: [],
        products: s.products.map((p) => {
          const sold = state.cart
            .filter((l) => l.productId === p.id)
            .reduce((sum, l) => sum + l.qty, 0)
          return sold > 0 ? { ...p, stock: Math.max(0, p.stock - sold) } : p
        }),
      }))
      return order
    },
    [state.cart]
  )

  const getProduct = React.useCallback(
    (slug: string) => state.products.find((p) => p.slug === slug && p.active),
    [state.products]
  )

  const adminUpsertProduct = React.useCallback((product: Product) => {
    setState((s) => {
      const exists = s.products.some((p) => p.id === product.id)
      return {
        ...s,
        products: exists
          ? s.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...s.products],
      }
    })
  }, [])

  const adminDeleteProduct = React.useCallback((id: string) => {
    setState((s) => ({ ...s, products: s.products.filter((p) => p.id !== id) }))
  }, [])

  const adminSetStock = React.useCallback((id: string, stock: number) => {
    setState((s) => ({
      ...s,
      products: s.products.map((p) => (p.id === id ? { ...p, stock: Math.max(0, stock) } : p)),
    }))
  }, [])

  const adminToggleActive = React.useCallback((id: string) => {
    setState((s) => ({
      ...s,
      products: s.products.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
    }))
  }, [])

  const adminUpdateOrderStatus = React.useCallback((id: string, status: OrderStatus) => {
    setState((s) => ({
      ...s,
      orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)),
    }))
  }, [])

  const resetDemoData = React.useCallback(() => {
    setState({ products: PRODUCTS, orders: seedOrders(), cart: [], wishlist: [] })
  }, [])

  const cartCount = state.cart.reduce((sum, l) => sum + l.qty, 0)
  const cartSubtotal = state.cart.reduce((sum, l) => sum + l.price * l.qty, 0)

  const value: StoreContextValue = {
    products: state.products,
    orders: state.orders,
    cart: state.cart,
    wishlist: state.wishlist,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    adminAuthed,
    setAdminAuthed,
    addToCart,
    updateQty,
    removeLine,
    clearCart,
    toggleWishlist,
    placeOrder,
    getProduct,
    adminUpsertProduct,
    adminDeleteProduct,
    adminSetStock,
    adminToggleActive,
    adminUpdateOrderStatus,
    resetDemoData,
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
