import { useRoute } from "@/lib/router"
import { RouterProvider } from "@/lib/router"
import { StoreProvider } from "@/lib/store"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { HomePage } from "@/pages/HomePage"
import { CartPage } from "@/pages/CartPage"
import { PiecePage } from "@/pages/PiecePage"
import { ShopPage, CollectionsPage, AboutPage } from "@/pages/ShopPages"
import { CraftPage, NotFoundPage } from "@/pages/StudioPages"

function Routes() {
  const { path } = useRoute()

  if (path.startsWith("/piece/")) return <PiecePage />
  if (path === "/cart") return <CartPage />
  if (path === "/shop") return <ShopPage />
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
      </StoreProvider>
    </RouterProvider>
  )
}
