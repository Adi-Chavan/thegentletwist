import * as React from "react"
import { Link, navigate } from "@/lib/router"
import { useStore, shippingFor, discountFor } from "@/lib/store"
import { formatINR, orderNumber } from "@/lib/format"
import { EXPRESS_SHIPPING, FREE_SHIPPING_THRESHOLD, PROMO_CODES } from "@/lib/types"
import type { Order } from "@/lib/types"
import { ProductImage } from "@/components/shop/ProductImage"
import { Reveal } from "@/components/Reveal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

type Stage = "cart" | "details" | "done"

export function CartPage() {
  const { products, cart, cartSubtotal, updateQty, removeLine, clearCart, placeOrder } = useStore()
  const [stage, setStage] = React.useState<Stage>("cart")
  const [delivery, setDelivery] = React.useState<"standard" | "express">("standard")
  const [payment, setPayment] = React.useState<"upi" | "card">("upi")
  const [promo, setPromo] = React.useState("")
  const [promoApplied, setPromoApplied] = React.useState<string | undefined>()
  const [order, setOrder] = React.useState<Order | null>(null)
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  })

  const shipping = shippingFor(cartSubtotal, delivery)
  const discount = discountFor(cartSubtotal, promoApplied)
  const total = Math.max(0, cartSubtotal + shipping - discount)
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  if (stage === "done" && order) {
    return (
      <div className="relative isolate container-lux flex min-h-[60svh] flex-col items-center justify-center py-10 text-center sm:py-12">
        <BotanicalSectionDecoration scene="quiet" />
        <Reveal>
          <p className="eyebrow text-muted-foreground">Order {orderNumber(order.id)}</p>
          <h1 className="mt-4 font-display text-display-xl font-semibold">
            Thank you, {order.customer.name.split(" ")[0]}.
          </h1>
          <p className="mx-auto mt-4 max-w-[30rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
            Your piece enters the studio queue today. Shaping begins within two working days — you will receive a
            note at {order.customer.email} when it ships.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button onClick={() => navigate("/shop")}>Continue shopping</Button>
            <Button variant="outline" onClick={() => navigate("/")}>
              Back home
            </Button>
          </div>
        </Reveal>
      </div>
    )
  }

  if (cart.length === 0) {
    return (
      <div className="relative isolate container-lux flex min-h-[60svh] flex-col items-center justify-center py-10 text-center sm:py-12">
        <BotanicalSectionDecoration scene="quiet" />
        <Reveal>
          <p className="eyebrow text-muted-foreground">Your cart</p>
          <h1 className="mt-4 font-display text-display-xl font-semibold">Quiet, for now.</h1>
          <p className="mx-auto mt-4 max-w-[28rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
            Nothing gathered yet. The pieces are made to order — shaped one bloom at a time, so the queue moves
            slowly and every piece is shaped for you.
          </p>
          <Button className="mt-8" onClick={() => navigate("/shop")}>
            Browse the pieces
          </Button>
        </Reveal>
      </div>
    )
  }

  const detailsValid =
    form.name.trim() !== "" &&
    form.email.includes("@") &&
    form.phone.trim() !== "" &&
    form.address.trim() !== "" &&
    form.city.trim() !== "" &&
    form.state.trim() !== "" &&
    form.pincode.trim() !== ""

  return (
    <div className="relative isolate container-lux grid gap-14 py-10 sm:py-12 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
      <BotanicalSectionDecoration scene="piece" clip={false} />
      <div>
        {stage === "cart" ? (
          <>
            <div className="flex items-baseline justify-between">
              <h1 className="font-display text-display-md font-semibold">Your cart</h1>
              <button
                className="text-[0.8125rem] text-muted-foreground underline-offset-4 hover:underline"
                onClick={() => {
                  clearCart()
                  setPromoApplied(undefined)
                }}
              >
                Clear cart
              </button>
            </div>

            <ul className="mt-8 divide-y divide-border/70">
              {cart.map((line) => (
                <li key={line.id} className="flex gap-5 py-6">
                  <Link to={`/piece/${line.slug}`} className="w-24 shrink-0 overflow-hidden border border-border/70">
                    {/* Resolve the variant photo from the live catalogue — a
                        persisted line's hashed URL may predate the build. */}
                    <ProductImage
                      image={
                        products
                          .find((p) => p.id === line.productId)
                          ?.variants.find((v) => v.id === line.variantId)?.image ?? line.image
                      }
                      alt={`${line.name} · ${line.variantName}`}
                      className="aspect-square"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <Link
                          to={`/piece/${line.slug}`}
                          className="text-[0.9375rem] font-semibold leading-snug"
                        >
                          {line.name}
                        </Link>
                        {line.variantName && (
                          <p className="mt-1 text-[0.8125rem] text-muted-foreground">{line.variantName}</p>
                        )}
                      </div>
                      <p className="shrink-0 text-[0.9375rem] font-medium">{formatINR(line.price * line.qty)}</p>
                    </div>

                    <div className="mt-4 flex items-center gap-4">
                      <div className="inline-flex items-center border border-border">
                        <button
                          className="px-3 py-1.5 text-[0.875rem] text-muted-foreground transition-colors hover:text-foreground"
                          onClick={() => updateQty(line.id, line.qty - 1)}
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="min-w-8 text-center text-[0.875rem]">{line.qty}</span>
                        <button
                          className="px-3 py-1.5 text-[0.875rem] text-muted-foreground transition-colors hover:text-foreground"
                          onClick={() => updateQty(line.id, line.qty + 1)}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="text-[0.8125rem] text-muted-foreground transition-colors hover:text-foreground"
                        onClick={() => removeLine(line.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <Label htmlFor="promo" className="eyebrow text-muted-foreground">
                  Promo code
                </Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    id="promo"
                    placeholder="GENTLE10"
                    value={promo}
                    onChange={(e) => setPromo(e.target.value)}
                    className="max-w-[14rem] uppercase"
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      const code = promo.trim().toUpperCase()
                      setPromoApplied(PROMO_CODES[code] !== undefined ? code : undefined)
                    }}
                  >
                    Apply
                  </Button>
                </div>
              </div>
              <Button size="lg" onClick={() => setStage("details")}>
                Checkout
              </Button>
            </div>
          </>
        ) : (
          <>
            <button
              className="text-[0.8125rem] text-muted-foreground underline-offset-4 hover:underline"
              onClick={() => setStage("cart")}
            >
              ← Back to cart
            </button>
            <h1 className="mt-4 font-display text-display-md font-semibold">Details</h1>

            <div className="mt-8 grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={form.name} onChange={set("name")} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={form.email} onChange={set("email")} className="mt-2" />
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={form.phone} onChange={set("phone")} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="pincode">Pincode</Label>
                  <Input id="pincode" value={form.pincode} onChange={set("pincode")} className="mt-2" />
                </div>
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Input id="address" value={form.address} onChange={set("address")} className="mt-2" />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={form.city} onChange={set("city")} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input id="state" value={form.state} onChange={set("state")} className="mt-2" />
                </div>
              </div>

              <Separator className="my-4" />

              <div>
                <Label className="eyebrow text-muted-foreground">Delivery</Label>
                <RadioGroup
                  value={delivery}
                  onValueChange={(v) => setDelivery(v as "standard" | "express")}
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                >
                  <Label htmlFor="delivery-standard" className="flex cursor-pointer items-start gap-3 border border-border p-4">
                    <RadioGroupItem id="delivery-standard" value="standard" />
                    <span>
                      <span className="block text-[0.875rem] font-medium">Standard · 5–7 days</span>
                      <span className="mt-1 block text-[0.8125rem] text-muted-foreground">
                        {cartSubtotal >= FREE_SHIPPING_THRESHOLD ? "Free" : formatINR(99)}
                      </span>
                    </span>
                  </Label>
                  <Label htmlFor="delivery-express" className="flex cursor-pointer items-start gap-3 border border-border p-4">
                    <RadioGroupItem id="delivery-express" value="express" />
                    <span>
                      <span className="block text-[0.875rem] font-medium">Express · 2–3 days</span>
                      <span className="mt-1 block text-[0.8125rem] text-muted-foreground">{formatINR(EXPRESS_SHIPPING)}</span>
                    </span>
                  </Label>
                </RadioGroup>
              </div>

              <div>
                <Label className="eyebrow text-muted-foreground">Payment</Label>
                <RadioGroup
                  value={payment}
                  onValueChange={(v) => setPayment(v as "upi" | "card")}
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                >
                  <Label htmlFor="payment-upi" className="flex cursor-pointer items-start gap-3 border border-border p-4">
                    <RadioGroupItem id="payment-upi" value="upi" />
                    <span>
                      <span className="block text-[0.875rem] font-medium">UPI</span>
                      <span className="mt-1 block text-[0.8125rem] text-muted-foreground">Pay on confirmation</span>
                    </span>
                  </Label>
                  <Label htmlFor="payment-card" className="flex cursor-pointer items-start gap-3 border border-border p-4">
                    <RadioGroupItem id="payment-card" value="card" />
                    <span>
                      <span className="block text-[0.875rem] font-medium">Card</span>
                      <span className="mt-1 block text-[0.8125rem] text-muted-foreground">Pay on confirmation</span>
                    </span>
                  </Label>
                </RadioGroup>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
              <p className="text-[0.8125rem] leading-relaxed text-muted-foreground sm:max-w-[22rem]">
                Orders are made to order — shaped one bloom at a time. You may cancel within 48 hours; after that
                the first petals are already shaped.
              </p>
              <Button
                size="lg"
                disabled={!detailsValid}
                onClick={() => {
                  setOrder(placeOrder({ ...form, delivery, payment, promo: promoApplied }))
                  setStage("done")
                }}
              >
                Place order · {formatINR(total)}
              </Button>
            </div>
          </>
        )}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card-lux p-6">
          <p className="eyebrow text-muted-foreground">Summary</p>
          <ul className="mt-5 space-y-2.5 text-[0.875rem]">
            <li className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatINR(cartSubtotal)}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>{shipping === 0 ? "Free" : formatINR(shipping)}</span>
            </li>
            {discount > 0 && (
              <li className="flex justify-between">
                <span className="text-muted-foreground">Discount ({promoApplied})</span>
                <span>−{formatINR(discount)}</span>
              </li>
            )}
          </ul>
          <Separator className="my-5" />
          <p className="flex items-baseline justify-between">
            <span className="text-[0.875rem]">Total</span>
            <span className="text-[1.125rem] font-semibold tracking-[-0.01em]">{formatINR(total)}</span>
          </p>
          <p className="accent-lux mt-5 text-[1rem] leading-relaxed text-muted-foreground">
            Wrapped in tissue with a hand-written note. Tied with twine, never plastic.
          </p>
        </div>
      </aside>
    </div>
  )
}


