import * as React from "react"
import { Link, navigate } from "@/lib/router"
import { useStore, resolveLine, shippingFor, discountFor } from "@/lib/store"
import { formatINR } from "@/lib/format"
import { FREE_SHIPPING_THRESHOLD, PROMO_CODES } from "@/lib/types"
import { ProductImage } from "@/components/shop/ProductImage"
import { Reveal } from "@/components/Reveal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { X } from "lucide-react"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

/**
 * Cart — gathers the pieces before checkout. Quantities, promo codes and the
 * summary (with a standard-shipping estimate) live here; the Checkout CTA
 * hands the persistent cart to the checkout page, which collects the
 * customer's details and derives the payable amount.
 */
export function CartPage() {
  const { cart, cartSubtotal, promo, updateQty, removeLine, clearCart, applyPromo, removePromo } =
    useStore()
  const [promoInput, setPromoInput] = React.useState("")
  const [promoError, setPromoError] = React.useState<string | undefined>()

  /* Estimate with standard delivery — the checkout page derives the real
     amount once the customer picks a delivery method. */
  const shipping = shippingFor(cartSubtotal, "standard")
  const discount = discountFor(cartSubtotal, promo)
  const total = Math.max(0, cartSubtotal + shipping - discount)
  const promoPercent = promo ? Math.round(PROMO_CODES[promo] * 100) : 0

  const applyPromoCode = () => {
    if (applyPromo(promoInput)) {
      setPromoInput("")
      setPromoError(undefined)
    } else {
      setPromoError("That code isn't valid — try GENTLE10.")
    }
  }

  if (cart.length === 0) {
    return (
      <div className="relative isolate container-lux flex min-h-[60svh] flex-col items-center justify-center py-10 text-center sm:py-12">
        <BotanicalSectionDecoration scene="quiet" />
        <Reveal>
          <p className="eyebrow text-muted-foreground">Your cart</p>
          <h1 className="mt-4 font-display text-display-xl font-semibold">Quiet, for now.</h1>
          <p className="mx-auto mt-4 max-w-[28rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
            Nothing gathered yet. Pieces are made to order.
          </p>
          <Button className="mt-8" onClick={() => navigate("/shop")}>
            Browse
          </Button>
        </Reveal>
      </div>
    )
  }

  return (
    <div className="relative isolate container-lux grid gap-14 py-10 sm:py-12 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
      <BotanicalSectionDecoration scene="cart" clip={false} />
      <div>
        <div className="flex items-baseline justify-between">
          <h1 className="font-display text-display-md font-semibold">Your cart</h1>
          <button
            className="text-[0.8125rem] text-muted-foreground underline-offset-4 hover:underline"
            onClick={clearCart}
          >
            Clear cart
          </button>
        </div>

        <ul className="mt-8 divide-y divide-border/70">
          {cart.map((line) => {
            const view = resolveLine(line)
            if (!view) return null
            return (
              <li key={view.line.id} className="flex gap-5 py-6">
                <Link to={`/piece/${view.slug}`} className="w-24 shrink-0 overflow-hidden border border-border/70">
                  {/* Photography and prices resolve from the live
                      catalogue — the persisted line carries identity only. */}
                  <ProductImage
                    image={view.image}
                    alt={`${view.name} · ${view.variantName}`}
                    className="aspect-square"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        to={`/piece/${view.slug}`}
                        className="text-[0.9375rem] font-semibold leading-snug"
                      >
                        {view.name}
                      </Link>
                      {view.variantName && (
                        <p className="mt-1 text-[0.8125rem] text-muted-foreground">{view.variantName}</p>
                      )}
                    </div>
                    <p className="shrink-0 text-[0.9375rem] font-medium">
                      {formatINR(view.unitPrice * view.line.qty)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-4">
                    <div className="inline-flex items-center border border-border">
                      <button
                        className="px-3 py-1.5 text-[0.875rem] text-muted-foreground transition-colors hover:text-foreground"
                        onClick={() => updateQty(view.line.id, view.line.qty - 1)}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center text-[0.875rem]">{view.line.qty}</span>
                      <button
                        className="px-3 py-1.5 text-[0.875rem] text-muted-foreground transition-colors hover:text-foreground"
                        onClick={() => updateQty(view.line.id, view.line.qty + 1)}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="text-[0.8125rem] text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => removeLine(view.line.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <Label htmlFor="promo" className="eyebrow text-muted-foreground">
              Promo code
            </Label>
            {promo ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-card py-1.5 pl-3 pr-1.5 text-[0.8125rem] font-medium tracking-[0.08em]">
                  {promo}
                  <button
                    type="button"
                    onClick={removePromo}
                    aria-label={`Remove promo code ${promo}`}
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </span>
                <span className="text-[0.8125rem] text-muted-foreground">
                  Applied — {promoPercent}% off your pieces.
                </span>
              </div>
            ) : (
              <>
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    applyPromoCode()
                  }}
                >
                  <Input
                    id="promo"
                    placeholder="GENTLE10"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    aria-invalid={promoError ? true : undefined}
                    className="max-w-[14rem] uppercase"
                  />
                  <Button variant="outline" type="submit">
                    Apply
                  </Button>
                </form>
                {promoError && (
                  <p role="alert" className="mt-1.5 text-[0.8125rem] text-destructive">
                    {promoError}
                  </p>
                )}
              </>
            )}
          </div>
          <Button size="lg" onClick={() => navigate("/checkout")}>
            Checkout
          </Button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card-lux p-6">
          <p className="eyebrow text-muted-foreground">Summary</p>
          <ul className="mt-5 space-y-2.5 text-[0.875rem]">
            <li className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted-foreground">Shipping (standard)</span>
              <span className="tabular-nums">{shipping === 0 ? "Free" : formatINR(shipping)}</span>
            </li>
            <li className="text-[0.75rem] leading-relaxed text-muted-foreground">
              {cartSubtotal >= FREE_SHIPPING_THRESHOLD ? (
                <span className="font-medium text-clay">Free standard shipping unlocked.</span>
              ) : (
                <>
                  <span className="font-medium text-clay">
                    {formatINR(FREE_SHIPPING_THRESHOLD - cartSubtotal)}
                  </span>{" "}
                  away from free standard shipping.
                </>
              )}
            </li>
            {discount > 0 && (
              <li className="flex justify-between">
                <span className="text-muted-foreground">Discount ({promo})</span>
                <span className="tabular-nums">−{formatINR(discount)}</span>
              </li>
            )}
          </ul>
          <Separator className="my-5" />
          <p className="flex items-baseline justify-between">
            <span className="text-[0.875rem]">Total</span>
            <span className="text-[1.125rem] font-semibold tracking-[-0.01em] tabular-nums">
              {formatINR(total)}
            </span>
          </p>
          <p className="accent-lux mt-5 text-[1rem] leading-relaxed text-muted-foreground">
            Wrapped in tissue with a hand-written note.
          </p>
        </div>
      </aside>
    </div>
  )
}
