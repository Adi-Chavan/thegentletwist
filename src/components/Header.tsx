import * as React from "react"
import { ChevronRight, Mail, Menu, ShoppingBag } from "lucide-react"
import { Link, useRoute } from "@/lib/router"
import { useStore } from "@/lib/store"
import { formatINR } from "@/lib/format"
import { buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

const NAV = [
  { to: "/shop", label: "Shop" },
  { to: "/collections", label: "Collections" },
  { to: "/craft", label: "Craft" },
  { to: "/about", label: "About" },
]

function isActive(path: string, to: string): boolean {
  return path === to || path.startsWith(`${to}/`)
}

/* Tracks whether the page has scrolled, so the bar can gain elevation
   without a hard border always being visible. rAF-throttled, passive. */
function useScrolled(threshold = 8): boolean {
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      setScrolled(window.scrollY > threshold)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [threshold])

  return scrolled
}

export function Header() {
  const { cartCount, cartSubtotal, setCartOpen } = useStore()
  const { path } = useRoute()
  const scrolled = useScrolled()

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[box-shadow,background-color] duration-300 ${
        scrolled
          ? "border-border/70 bg-background/95 shadow-[0_1px_12px_rgba(48,36,26,0.07)] backdrop-blur-md"
          : "border-border/70 bg-background/85 backdrop-blur-md"
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2 focus:text-[0.8125rem] focus:font-medium focus:text-foreground focus:shadow-md focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Skip to content
      </a>

      <div className="container-lux flex h-16 items-center justify-between gap-4">
        <Link to="/" className="min-w-0" aria-label="The Gentle Twist, home">
          <span className="block truncate font-display text-[1.5rem] font-semibold tracking-[-0.01em]">
            The Gentle Twist
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          {NAV.map((item) => {
            const active = isActive(path, item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`link-lux ${active ? "text-foreground" : "text-muted-foreground"}`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {/* The bag opens the cart drawer — one control, every viewport;
              count badge always visible, label hidden on the smallest
              screens. */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={buttonVariants({ size: "sm" })}
            aria-label={`Open cart — ${cartCount} ${cartCount === 1 ? "piece" : "pieces"}, subtotal ${formatINR(cartSubtotal)}`}
          >
            <ShoppingBag aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary-foreground/20 px-1.5 text-[0.6875rem] font-semibold tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <MobileNav />
        </div>
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Mobile navigation — full-screen-width-safe drawer with the primary  */
/* routes, cart and commission contact. Closes on route change.        */
/* ------------------------------------------------------------------ */

function MobileNav() {
  const [open, setOpen] = React.useState(false)
  const { path } = useRoute()
  const { cartCount, setCartOpen } = useStore()

  /* The router dispatches popstate on every navigation (links, back,
     forward) — closing on that event covers all route changes without
     re-rendering the effect per path. */
  React.useEffect(() => {
    const close = () => setOpen(false)
    window.addEventListener("popstate", close)
    return () => window.removeEventListener("popstate", close)
  }, [])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className={`md:hidden ${buttonVariants({ variant: "ghost", size: "icon-sm" })}`}
        aria-label="Open menu"
      >
        <Menu />
      </SheetTrigger>

      <SheetContent side="right" className="w-[min(19rem,85vw)] gap-0">
        <SheetHeader className="border-b border-border/70 pb-4 pr-10">
          <SheetTitle className="font-display text-[1.25rem] font-semibold">The Gentle Twist</SheetTitle>
          <SheetDescription className="text-[0.8125rem]">Studio No. 4 · Erode, Mumbai</SheetDescription>
        </SheetHeader>

        <nav aria-label="Mobile" className="flex flex-col gap-1 p-3">
          {NAV.map((item) => {
            const active = isActive(path, item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`flex h-12 items-center justify-between rounded-lg px-3 text-[0.95rem] transition-colors ${
                  active
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {item.label}
                <ChevronRight className="size-4 opacity-50" aria-hidden="true" />
              </Link>
            )
          })}
        </nav>

        <div className="mt-auto space-y-1 border-t border-border/70 p-3">
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              setCartOpen(true)
            }}
            className={`flex h-12 w-full items-center justify-between rounded-lg px-3 text-[0.95rem] transition-colors ${
              isActive(path, "/cart")
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <ShoppingBag className="size-4" aria-hidden="true" />
              Cart
            </span>
            {cartCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-clay px-1.5 text-[0.6875rem] font-semibold text-clay-foreground tabular-nums">
                {cartCount}
              </span>
            )}
          </button>
          <a
            href="mailto:studio@thegentletwist.in?subject=Commission%20enquiry"
            className="flex h-12 items-center gap-2.5 rounded-lg px-3 text-[0.95rem] text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <Mail className="size-4" aria-hidden="true" />
            Begin a commission
          </a>
          <p className="accent-lux px-3 pb-1 pt-3 text-[1.05rem] leading-relaxed text-muted-foreground">
            Shaped by hand · One stem at a time
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}
