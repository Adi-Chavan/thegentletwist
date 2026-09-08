import { Link, navigate } from "@/lib/router"
import { useStore, resolveLine } from "@/lib/store"
import { formatINR } from "@/lib/format"
import { FREE_SHIPPING_THRESHOLD } from "@/lib/types"
import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ProductImage } from "@/components/shop/ProductImage"

/**
 * Cart drawer — the global cart surface, mounted once at the app root.
 *
 * Single source of truth: open state lives in the store (`cartOpen`), line
 * data in the persisted cart, so the navbar count, PDP and this drawer can
 * never drift. Slide/fade, Escape and click-outside dismissal come from the
 * shared Sheet primitive; the checkout CTA hands the cart to the checkout
 * page, which collects the customer's details.
 */
export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateQty, removeLine, cartCount, cartSubtotal } = useStore()

  const goTo = (to: string) => {
    setCartOpen(false)
    navigate(to)
  }

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      {/* min(26rem, 100vw) — full-bleed on phones, fixed width from ~416px
          up, so the drawer can never overflow the viewport. */}
      <SheetContent side="right" className="w-[min(26rem,100vw)] sm:max-w-[26rem] gap-0">
        <SheetHeader className="border-b border-border/70 pb-4 pr-10">
          <SheetTitle className="font-display text-[1.25rem] font-semibold">
            Your cart{cartCount > 0 ? ` · ${cartCount}` : ""}
          </SheetTitle>
          <SheetDescription className="text-[0.8125rem]">
            Made to order — shaped one bloom at a time.
          </SheetDescription>
        </SheetHeader>

        {cart.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground">
              <ShoppingBag className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-[1.25rem] font-semibold">Quiet, for now.</p>
              <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted-foreground">
                Nothing gathered yet — every piece is shaped for you, one bloom at a time.
              </p>
            </div>
            <Button onClick={() => goTo("/shop")}>Browse the pieces</Button>
          </div>
        ) : (
          <>
            <ul className="min-h-0 flex-1 divide-y divide-border/70 overflow-y-auto px-4">
              {cart.map((line) => {
                const view = resolveLine(line)
                if (!view) return null
                return (
                  <li key={view.line.id} className="flex gap-4 py-4">
                    <Link
                      to={`/piece/${view.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="w-20 shrink-0 overflow-hidden border border-border/70"
                    >
                      {/* Photography and prices resolve from the live
                          catalogue — the persisted line carries identity only. */}
                      <ProductImage
                        image={view.image}
                        alt={`${view.name} · ${view.variantName}`}
                        className="aspect-square"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/piece/${view.slug}`}
                            onClick={() => setCartOpen(false)}
                            className="block truncate text-[0.875rem] font-semibold leading-snug"
                          >
                            {view.name}
                          </Link>
                          {view.variantName && (
                            <p className="mt-0.5 truncate text-[0.75rem] text-muted-foreground">
                              {view.variantName}
                            </p>
                          )}
                        </div>
                        <p className="shrink-0 text-[0.875rem] font-medium">
                          {formatINR(view.unitPrice * view.line.qty)}
                        </p>
                      </div>

                      <div className="mt-auto flex items-center gap-3 pt-2.5">
                        <div className="inline-flex items-center border border-border">
                          <button
                            onClick={() => updateQty(view.line.id, view.line.qty - 1)}
                            aria-label={`Decrease quantity of ${view.name}`}
                            className="px-2.5 py-1 text-[0.875rem] text-muted-foreground transition-colors hover:text-foreground"
                          >
                            −
                          </button>
                          <span className="min-w-6 text-center text-[0.8125rem] tabular-nums">
                            {view.line.qty}
                          </span>
                          <button
                            onClick={() => updateQty(view.line.id, view.line.qty + 1)}
                            aria-label={`Increase quantity of ${view.name}`}
                            className="px-2.5 py-1 text-[0.875rem] text-muted-foreground transition-colors hover:text-foreground"
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => removeLine(view.line.id)}
                          className="text-[0.75rem] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="border-t border-border/70 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between">
                <span className="text-[0.875rem]">Subtotal</span>
                <span className="text-[1.05rem] font-semibold tracking-[-0.01em]">
                  {formatINR(cartSubtotal)}
                </span>
              </div>
              <p className="mt-1.5 text-[0.75rem] leading-snug text-muted-foreground">
                {cartSubtotal >= FREE_SHIPPING_THRESHOLD
                  ? "Free standard shipping unlocked."
                  : `${formatINR(FREE_SHIPPING_THRESHOLD - cartSubtotal)} away from free standard shipping.`}
              </p>
              <Button size="lg" className="mt-4 w-full" onClick={() => goTo("/checkout")}>
                Checkout
              </Button>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="mt-3 w-full text-center text-[0.8125rem] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Continue shopping
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
