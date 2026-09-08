import { useRoute } from "@/lib/router"
import { RouterProvider } from "@/lib/router"
import { StoreProvider } from "@/lib/store"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { CartDrawer } from "@/components/cart/CartDrawer"
import { HomePage } from "@/pages/HomePage"
import { CartPage } from "@/pages/CartPage"
import { CheckoutPage } from "@/pages/CheckoutPage"
import { PiecePage } from "@/pages/PiecePage"
import { ShopPage, CollectionsPage, AboutPage } from "@/pages/ShopPages"
import { CraftPage, NotFoundPage } from "@/pages/StudioPages"

function Routes() {
  const { path, query } = useRoute()

  if (path.startsWith("/piece/")) return <PiecePage key={path} />
  if (path === "/cart") return <CartPage />
  /* Checkout is its own surface — it reads the persistent cart from the
     store, so the pieces, quantities and promo always match the cart. */
  if (path === "/checkout") return <CheckoutPage />
  /* Keyed by the query string so shop filters live in the URL — the page
     re-initialises from `?category` / `?collection` on every change and the
     filters can never drift from the address bar. */
  if (path === "/shop") return <ShopPage key={query.toString()} />
  if (path === "/collections") return <CollectionsPage />
  if (path === "/craft") return <CraftPage />
  if (path === "/about") return <AboutPage />
  if (path === "/") return <HomePage />
  return <NotFoundPage />
}

export default function App() {
  return (
    <RouterProvider>
      <StoreProvider>
        <div className="flex min-h-svh flex-col">
          <Header />
          <main id="main" className="relative flex-1">
            <Routes />
          </main>
          <Footer />
        </div>
        {/* One global cart drawer, driven by the store — available on every
            route, always in sync with the navbar count and PDP. */}
        <CartDrawer />
      </StoreProvider>
    </RouterProvider>
  )
}
