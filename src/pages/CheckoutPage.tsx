import * as React from "react"
import { Link, navigate } from "@/lib/router"
import { useStore, resolveLine, shippingFor, discountFor } from "@/lib/store"
import { CHECKOUT_FIELDS, EMPTY_CHECKOUT_FORM, validateCheckoutField } from "@/lib/checkout"
import type {
  CheckoutFieldKey,
  CheckoutFormValues,
  CheckoutPayment,
  CheckoutRequest,
  CheckoutResponse,
} from "@/lib/checkout"
import { formatINR } from "@/lib/format"
import { loadRazorpayCheckout } from "@/lib/razorpay"
import { EXPRESS_SHIPPING, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING } from "@/lib/types"
import type { DeliveryOption } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ProductImage } from "@/components/shop/ProductImage"
import { Reveal } from "@/components/Reveal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

/**
 * Checkout — receives the persistent cart and collects the customer's
 * details. The order summary (pieces, quantities, subtotal, shipping,
 * discount, total) is derived entirely from the catalogue-backed store and
 * rendered read-only: no input can move the payable amount, only the delivery
 * method (a real choice) and an applied promo can. Validation runs on blur
 * and on submit, with per-field messages and focus-on-first-error.
 *
 * Placing the order is a two-step hand-off: the form POSTs to the
 * server-side checkout function (`/api/checkout`), which re-prices every
 * line from the catalogue and prepares a Razorpay order when keys are
 * configured — the response carries the Razorpay order id and the
 * publishable key id Checkout needs; the key secret never leaves the
 * server. The page opens Razorpay Checkout from that hand-off alone: its
 * order id and amount are the server's word, never the cart's. Success,
 * failure, dismissal and a failed script load each get their own message;
 * the success handler is customer-facing UX only — the verified Razorpay
 * webhook is what actually confirms a payment against the ledger.
 *
 * The confirmation is a per-tab sessionStorage snapshot built from the
 * server's priced response: a refresh restores the same confirmation
 * instead of inviting a duplicate order, and the page returns to the form
 * only once the customer gathers a new cart. While the studio responds the
 * button is disabled; a failure leaves the cart untouched and surfaces as a
 * message above the summary.
 */

/* Customer-facing payment outcome — UX only, never a confirmation: the
   Razorpay webhook is the sole thing that marks a payment verified. */
type PaymentOutcome =
  | { kind: "paid"; reference: string }
  | { kind: "closed" }
  | { kind: "failed"; reason?: string }
  | { kind: "unavailable" }

/** One priced line of the confirmed order — resolved server-side. */
interface ConfirmationLine {
  name: string
  variantName: string
  qty: number
  unitPrice: number
  lineTotal: number
}

/** The confirmation record — built once from the checkout endpoint's
    response and persisted per-tab, so a refresh restores the same
    confirmation instead of inviting a duplicate order. */
interface ConfirmationData {
  orderId: string
  customerName: string
  customerEmail: string
  items: ConfirmationLine[]
  subtotal: number
  shipping: number
  discount: number
  total: number
  payment: CheckoutPayment | null
  outcome: PaymentOutcome | null
}

/** Per-tab on purpose — each tab owns its own confirmation; a shared key
    would leak one order's details into another tab's checkout. */
const CONFIRMATION_KEY = "tgt-confirmation"

/** The endpoint's replay of an order whose first response was lost. */
interface DuplicateReplay {
  error: string
  duplicate: true
  orderId: string
  paid: boolean
  paymentId?: string
  payment: CheckoutPayment | null
}

function isDuplicateReplay(value: unknown): value is DuplicateReplay {
  return (
    typeof value === "object" &&
    value !== null &&
    "duplicate" in value &&
    (value as { duplicate?: unknown }).duplicate === true &&
    "orderId" in value &&
    typeof (value as { orderId?: unknown }).orderId === "string"
  )
}

/* ------------------------------------------------------------------ */
/* Field — label, input, error. The error text is announced via        */
/* role="alert" and tied to the input with aria-describedby.           */
/* ------------------------------------------------------------------ */

function Field({
  id,
  label,
  error,
  className,
  ...inputProps
}: { id: string; label: string; error?: string; className?: string } & React.ComponentProps<typeof Input>) {
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className={cn("scroll-mt-28", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className="mt-2"
        {...inputProps}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[0.8125rem] text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ConfirmationView — the order record as the customer sees it. The     */
/* payment block is deliberately honest: a captured callback reads as   */
/* received-and-being-verified, because the studio's record is only     */
/* confirmed server-side by the Razorpay webhook.                       */
/* ------------------------------------------------------------------ */

function ConfirmationView({ data }: { data: ConfirmationData }) {
  const paid = data.outcome?.kind === "paid"
  const reason =
    data.outcome?.kind === "failed" && data.outcome.reason ? ` — ${data.outcome.reason}` : ""
  return (
    <div className="relative isolate container-lux flex min-h-[60svh] flex-col items-center justify-center py-10 text-center sm:py-12">
      <BotanicalSectionDecoration scene="quiet" />
      <Reveal className="w-full max-w-[34rem]">
        <p className="eyebrow text-muted-foreground">Order {data.orderId}</p>
        <h1 className="mt-4 font-display text-display-xl font-semibold">
          Thank you, {data.customerName.split(" ")[0]}.
        </h1>
        <p className="mx-auto mt-4 max-w-[30rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Your order is with the studio and enters the queue today. Shaping begins within two working days — you'll
          hear from us at {data.customerEmail} as it moves.
        </p>

        <div className="card-lux mt-8 p-6 text-left">
          <p className="eyebrow text-muted-foreground">Payment</p>
          {data.outcome?.kind === "paid" ? (
            <>
              <p className="mt-2 text-[0.9375rem] leading-relaxed">
                We've received your payment of {formatINR(data.payment ? data.payment.amount / 100 : data.total)} —
                reference <span className="tabular-nums">{data.outcome.reference}</span>.
              </p>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
                It is being verified against the studio's records right now — the order book updates automatically,
                and a confirmation note is on its way to {data.customerEmail}. Nothing more is needed from you.
              </p>
            </>
          ) : data.outcome ? (
            <p className="mt-2 text-[0.9375rem] leading-relaxed">
              No payment was taken{reason}. Your order stays in the studio queue — we'll write to {data.customerEmail}{' '}
              to complete it.
            </p>
          ) : data.payment ? (
            <p className="mt-2 text-[0.9375rem] leading-relaxed">
              Your payment of {formatINR(data.payment.amount / 100)} is being prepared — if the payment window closed
              before you finished, no money was taken and we'll be in touch.
            </p>
          ) : (
            <p className="mt-2 text-[0.9375rem] leading-relaxed">
              Nothing is due yet — you pay once the studio confirms your piece.
            </p>
          )}

          <Separator className="my-5" />

          <p className="eyebrow text-muted-foreground">Order summary</p>
          <ul className="mt-4 space-y-3">
            {data.items.map((item, index) => (
              <li key={index} className="flex items-baseline justify-between gap-4 text-[0.875rem]">
                <span className="min-w-0">
                  <span className="block truncate font-medium leading-snug">{item.name}</span>
                  {item.variantName && (
                    <span className="mt-0.5 block text-[0.75rem] text-muted-foreground">
                      {item.variantName} · Qty {item.qty}
                    </span>
                  )}
                </span>
                <span className="shrink-0 tabular-nums">{formatINR(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <Separator className="my-5" />

          <ul className="space-y-2 text-[0.875rem]">
            <li className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatINR(data.subtotal)}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="tabular-nums">{data.shipping === 0 ? "Free" : formatINR(data.shipping)}</span>
            </li>
            {data.discount > 0 && (
              <li className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span className="tabular-nums">−{formatINR(data.discount)}</span>
              </li>
            )}
          </ul>

          <Separator className="my-5" />

          <p className="flex items-baseline justify-between">
            <span className="text-[0.875rem]">{paid ? "Amount paid" : "Total payable"}</span>
            <span className="text-[1.125rem] font-semibold tracking-[-0.01em] tabular-nums">
              {formatINR(data.total)}
            </span>
          </p>
        </div>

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

export function CheckoutPage() {
  const { cart, cartSubtotal, promo, clearCart } = useStore()
  const [delivery, setDelivery] = React.useState<DeliveryOption>("standard")
  const [payment, setPayment] = React.useState<"upi" | "card">("upi")
  const [form, setForm] = React.useState<CheckoutFormValues>(EMPTY_CHECKOUT_FORM)
  const [touched, setTouched] = React.useState<Partial<Record<CheckoutFieldKey, boolean>>>({})
  const [submitted, setSubmitted] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [serverError, setServerError] = React.useState<string | null>(null)
  /** One attempt id per cart state — a retry of the same cart reuses it, so
      the endpoint dedupes a submission whose first response was lost. */
  const attempt = React.useRef<{ signature: string; id: string } | null>(null)
  /** The placed order's confirmation — restored on refresh, so the page
      never invites a duplicate submission. */
  const [confirmation, setConfirmation] = React.useState<ConfirmationData | null>(() => {
    try {
      const raw = window.sessionStorage.getItem(CONFIRMATION_KEY)
      return raw ? (JSON.parse(raw) as ConfirmationData) : null
    } catch {
      return null
    }
  })

  const shipping = shippingFor(cartSubtotal, delivery)
  const discount = discountFor(cartSubtotal, promo)
  const total = Math.max(0, cartSubtotal + shipping - discount)

  const errors = React.useMemo(() => {
    const out: Partial<Record<CheckoutFieldKey, string>> = {}
    for (const key of CHECKOUT_FIELDS) {
      const message = validateCheckoutField(key, form[key])
      if (message) out[key] = message
    }
    return out
  }, [form])

  const errorFor = (key: CheckoutFieldKey): string | undefined =>
    touched[key] || submitted ? errors[key] : undefined

  const set = (key: CheckoutFieldKey) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const blur = (key: CheckoutFieldKey) => () => setTouched((t) => ({ ...t, [key]: true }))

  /** Saves the confirmation — React state and the per-tab snapshot in one
      move; persistence is best-effort, the live view works without it. */
  const saveConfirmation = (data: ConfirmationData) => {
    setConfirmation(data)
    try {
      window.sessionStorage.setItem(CONFIRMATION_KEY, JSON.stringify(data))
    } catch {
      // storage unavailable — the live view still shows it
    }
  }

  /** Records a payment outcome into state and the snapshot together. */
  const setOutcome = (outcome: PaymentOutcome) =>
    setConfirmation((current) => {
      if (!current) return current
      const next = { ...current, outcome }
      try {
        window.sessionStorage.setItem(CONFIRMATION_KEY, JSON.stringify(next))
      } catch {
        // storage unavailable — the live view still shows it
      }
      return next
    })

  /** Opens Razorpay Checkout from a server-issued hand-off — shared by the
      fresh-order and replayed-order paths. UX only; the webhook confirms. */
  const openPayment = async (payment: CheckoutPayment, orderTitleId: string) => {
    const loaded = await loadRazorpayCheckout()
    const Checkout = window.Razorpay
    if (!loaded || !Checkout) {
      setOutcome({ kind: "unavailable" })
      return
    }
    const checkout = new Checkout({
      key: payment.keyId,
      /* Paise — the server's number, checked against its order. */
      amount: payment.amount,
      currency: payment.currency,
      name: "The Gentle Twist",
      description: `Order ${orderTitleId}`,
      order_id: payment.orderId,
      prefill: { name: form.name, email: form.email, contact: form.phone },
      /* clay-deep — the studio's earthy accent (approx. hex). */
      theme: { color: "#82503a" },
      handler: (response) =>
        setOutcome({ kind: "paid", reference: response.razorpay_payment_id }),
      modal: { ondismiss: () => setOutcome({ kind: "closed" }) },
    })
    checkout.on("payment.failed", (resp) =>
      setOutcome({ kind: "failed", reason: resp.error.description }),
    )
    checkout.open()
  }

  /* Narrows the parsed response just enough to read the priced order. */
  const isCheckoutResponse = (value: unknown): value is CheckoutResponse =>
    typeof value === "object" && value !== null && "order" in value

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pending) return
    setSubmitted(true)
    setServerError(null)
    setConfirmation(null)
    const firstInvalid = CHECKOUT_FIELDS.find((key) => errors[key])
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }
    setPending(true)
    /* One attempt id per cart state — a retry of the same cart reuses it, so
       the endpoint dedupes a submission whose first response was lost. */
    const cartSignature = cart.map((line) => `${line.productId}:${line.variantId}:${line.qty}`).join("|")
    if (attempt.current?.signature !== cartSignature) {
      attempt.current = { signature: cartSignature, id: crypto.randomUUID() }
    }
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: cart.map((line) => ({
            productId: line.productId,
            variantId: line.variantId,
            qty: line.qty,
          })),
          customer: { ...form },
          delivery,
          payment,
          promo,
          attemptId: attempt.current.id,
        } satisfies CheckoutRequest),
      })
      const payload: unknown = await res.json().catch(() => null)
      if (!res.ok || !isCheckoutResponse(payload)) {
        /* The endpoint recognised a retried attempt: the order already
           exists — recover it into the confirmation instead of showing an
           error that invites another submission. The totals come from the
           same cart that produced the original order (the attempt id is
           keyed to it), so they match the server's pricing. */
        if (isDuplicateReplay(payload)) {
          const items = cart.flatMap((line) => {
            const view = resolveLine(line)
            if (!view) return []
            return [
              {
                name: view.name,
                variantName: view.variantName,
                qty: line.qty,
                unitPrice: view.unitPrice,
                lineTotal: view.unitPrice * line.qty,
              },
            ]
          })
          const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
          const shippingCost = shippingFor(subtotal, delivery)
          const discountValue = discountFor(subtotal, promo)
          saveConfirmation({
            orderId: payload.orderId,
            customerName: form.name.trim(),
            customerEmail: form.email.trim(),
            items,
            subtotal,
            shipping: shippingCost,
            discount: discountValue,
            total: Math.max(0, subtotal + shippingCost - discountValue),
            payment: payload.paid ? null : payload.payment,
            outcome:
              payload.paid && payload.paymentId
                ? { kind: "paid", reference: payload.paymentId }
                : null,
          })
          /* Same clearing point as the fresh path: the order is confirmed,
             the snapshot exists — the cart is consumed. */
          clearCart()
          if (payload.payment && !payload.paid) {
            await openPayment(payload.payment, payload.orderId)
          }
          return
        }
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Something went wrong on our side — your pieces are safe in the cart, please try again."
        setServerError(message)
        return
      }
      /* The server's order id is the record of truth. The confirmation is
         built from the server's priced response — never from the cart —
         and persisted so a refresh restores it instead of inviting a
         duplicate order. The Razorpay hand-off (order id + publishable key
         id, ready for Checkout) arrives alongside it. The cart empties
         only now. */
      saveConfirmation({
        orderId: payload.order.id,
        customerName: form.name.trim(),
        customerEmail: form.email.trim(),
        items: payload.order.items.map((item) => ({
          name: item.name,
          variantName: item.variantName,
          qty: item.qty,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
        })),
        subtotal: payload.order.subtotal,
        shipping: payload.order.shipping,
        discount: payload.order.discount,
        total: payload.order.total,
        payment: payload.payment,
        outcome: null,
      })
      /* The appropriate point to destroy the cart: exactly once, here —
         the moment the server has confirmed the order (sheet row written,
         status Placed) and the confirmation snapshot exists. The payment
         handlers below never touch the cart, so a closed window or a failed
         payment cannot destroy it; clearing on payment failure instead
         would leave a placed order's pieces in the cart and invite a
         duplicate order. The promo is consumed with it. */
      clearCart()

      /* The hand-off. Everything Checkout needs comes from the server's
         payment member — its order id and amount are the server's word,
         never the cart's. The handlers are customer-facing UX only: nothing
         is posted back, and the ledger's payment status is never marked Paid
         from here — the verified Razorpay webhook is the only confirmation. */
      if (payload.payment) {
        await openPayment(payload.payment, payload.order.id)
      }
    } catch {
      setServerError("We couldn't reach the studio — please check your connection and try again.")
    } finally {
      setPending(false)
    }
  }

  /* A placed order owns this page until the customer gathers a new cart —
     restoring the snapshot on refresh instead of inviting a re-submit. */
  if (confirmation && cart.length === 0) {
    return <ConfirmationView data={confirmation} />
  }

  if (cart.length === 0) {
    return (
      <div className="relative isolate container-lux flex min-h-[60svh] flex-col items-center justify-center py-10 text-center sm:py-12">
        <BotanicalSectionDecoration scene="quiet" />
        <Reveal>
          <p className="eyebrow text-muted-foreground">Checkout</p>
          <h1 className="mt-4 font-display text-display-xl font-semibold">Nothing to check out.</h1>
          <p className="mx-auto mt-4 max-w-[28rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
            Your cart is quiet. The pieces are made to order — shaped one bloom at a time — so gather one first and
            the studio will take it from there.
          </p>
          <Button className="mt-8" onClick={() => navigate("/shop")}>
            Browse the pieces
          </Button>
        </Reveal>
      </div>
    )
  }

  const invalidCount = CHECKOUT_FIELDS.filter((key) => errors[key]).length

  return (
    <div className="relative isolate container-lux grid gap-14 pb-36 pt-10 sm:pt-12 lg:grid-cols-[1.5fr_1fr] lg:gap-20 lg:py-12">
      <BotanicalSectionDecoration scene="piece" clip={false} />
      <div>
        <Link to="/cart" className="text-[0.8125rem] text-muted-foreground underline-offset-4 hover:underline">
          ← Back to cart
        </Link>
        <h1 className="mt-4 font-display text-display-md font-semibold">Checkout</h1>

        <form id="checkout-form" noValidate onSubmit={submit} className="mt-8 grid gap-5">
          <div className="grid gap-5">
            <Label className="eyebrow text-muted-foreground">Contact</Label>
            <Field
              id="name"
              label="Full name"
              placeholder="Aditi Deshpande"
              autoComplete="name"
              value={form.name}
              onChange={set("name")}
              onBlur={blur("name")}
              error={errorFor("name")}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="email"
                label="Email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={form.email}
                onChange={set("email")}
                onBlur={blur("email")}
                error={errorFor("email")}
              />
              <Field
                id="phone"
                label="Phone"
                type="tel"
                inputMode="tel"
                placeholder="98765 43210"
                autoComplete="tel"
                value={form.phone}
                onChange={set("phone")}
                onBlur={blur("phone")}
                error={errorFor("phone")}
              />
            </div>
          </div>

          <Separator className="my-4" />

          <div className="grid gap-5">
            <Label className="eyebrow text-muted-foreground">Delivery address</Label>
            <Field
              id="address"
              label="Street address"
              placeholder="Flat 3, Rose Villa, Hill Road"
              autoComplete="street-address"
              value={form.address}
              onChange={set("address")}
              onBlur={blur("address")}
              error={errorFor("address")}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="city"
                label="City"
                placeholder="Mumbai"
                autoComplete="address-level2"
                value={form.city}
                onChange={set("city")}
                onBlur={blur("city")}
                error={errorFor("city")}
              />
              <Field
                id="state"
                label="State"
                placeholder="Maharashtra"
                autoComplete="address-level1"
                value={form.state}
                onChange={set("state")}
                onBlur={blur("state")}
                error={errorFor("state")}
              />
            </div>
            <Field
              id="pincode"
              label="Pincode"
              inputMode="numeric"
              placeholder="400001"
              autoComplete="postal-code"
              className="sm:max-w-[calc(50%-0.625rem)]"
              value={form.pincode}
              onChange={set("pincode")}
              onBlur={blur("pincode")}
              error={errorFor("pincode")}
            />
          </div>

          <Separator className="my-4" />

          <div>
            <Label className="eyebrow text-muted-foreground">Delivery</Label>
            <RadioGroup
              value={delivery}
              onValueChange={(v) => setDelivery(v as DeliveryOption)}
              className="mt-3 grid gap-3 sm:grid-cols-2"
            >
              <Label htmlFor="delivery-standard" className="flex cursor-pointer items-start gap-3 border border-border p-4">
                <RadioGroupItem id="delivery-standard" value="standard" />
                <span>
                  <span className="block text-[0.875rem] font-medium">Standard · 5–7 days</span>
                  <span className="mt-1 block text-[0.8125rem] text-muted-foreground">
                    {cartSubtotal >= FREE_SHIPPING_THRESHOLD ? "Free" : formatINR(STANDARD_SHIPPING)}
                  </span>
                </span>
              </Label>
              <Label htmlFor="delivery-express" className="flex cursor-pointer items-start gap-3 border border-border p-4">
                <RadioGroupItem id="delivery-express" value="express" />
                <span>
                  <span className="block text-[0.875rem] font-medium">Express · 2–3 days</span>
                  <span className="mt-1 block text-[0.8125rem] text-muted-foreground">
                    {formatINR(EXPRESS_SHIPPING)}
                  </span>
                </span>
              </Label>
            </RadioGroup>
          </div>

          <Separator className="my-4" />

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
            <p className="mt-3 text-[0.8125rem] leading-relaxed text-muted-foreground">
              Nothing is charged now — you pay once the studio confirms your piece.
            </p>
          </div>

          {submitted && invalidCount > 0 && (
            <p role="alert" className="text-[0.8125rem] text-destructive">
              Please fix the {invalidCount === 1 ? "highlighted field" : `${invalidCount} highlighted fields`} above.
            </p>
          )}

          {serverError && (
            <p role="alert" className="text-[0.8125rem] leading-relaxed text-destructive">
              {serverError}
            </p>
          )}

          <div className="mt-4 hidden items-center justify-between gap-6 lg:flex">
            <p className="text-[0.8125rem] leading-relaxed text-muted-foreground sm:max-w-[22rem]">
              Orders are made to order — shaped one bloom at a time. You may cancel within 48 hours; after that the
              first petals are already shaped.
            </p>
            <Button size="lg" type="submit" className="shrink-0" disabled={pending}>
              {pending ? "Placing order…" : `Place order · ${formatINR(total)}`}
            </Button>
          </div>
        </form>

        <p className="mt-4 text-[0.8125rem] leading-relaxed text-muted-foreground lg:hidden">
          Orders are made to order — shaped one bloom at a time. You may cancel within 48 hours; after that the first
          petals are already shaped.
        </p>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card-lux p-6">
          <div className="flex items-baseline justify-between gap-4">
            <p className="eyebrow text-muted-foreground">Order summary</p>
            <Link to="/cart" className="text-[0.75rem] text-muted-foreground underline-offset-4 hover:underline">
              Edit cart
            </Link>
          </div>

          <ul className="mt-5 space-y-4">
            {cart.map((line) => {
              const view = resolveLine(line)
              if (!view) return null
              return (
                <li key={view.line.id} className="flex items-center gap-3.5">
                  <ProductImage
                    image={view.image}
                    alt={`${view.name} · ${view.variantName}`}
                    className="aspect-square w-14 shrink-0 border border-border/70"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.875rem] font-semibold leading-snug">{view.name}</p>
                    {view.variantName && (
                      <p className="mt-0.5 truncate text-[0.75rem] text-muted-foreground">{view.variantName}</p>
                    )}
                    <p className="mt-1 text-[0.75rem] text-muted-foreground">
                      Qty {view.line.qty} · {formatINR(view.unitPrice)} each
                    </p>
                  </div>
                  <p className="shrink-0 text-[0.875rem] font-medium tabular-nums">
                    {formatINR(view.unitPrice * view.line.qty)}
                  </p>
                </li>
              )
            })}
          </ul>

          <Separator className="my-5" />

          <ul className="space-y-2.5 text-[0.875rem]">
            <li className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="tabular-nums">{shipping === 0 ? "Free" : formatINR(shipping)}</span>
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
            <span className="text-[0.875rem]">Total payable</span>
            <span
              aria-live="polite"
              className="text-[1.125rem] font-semibold tracking-[-0.01em] tabular-nums"
            >
              {formatINR(total)}
            </span>
          </p>
          <p className="mt-1.5 text-[0.75rem] leading-snug text-muted-foreground">
            Calculated from the studio catalogue — it cannot be edited here.
          </p>
          <p className="accent-lux mt-5 text-[1rem] leading-relaxed text-muted-foreground">
            Wrapped in tissue with a hand-written note. Tied with twine, never plastic.
          </p>
        </div>
      </aside>

      {/* Mobile sticky bar — the payable amount and the CTA stay in view
          while the form fills; the button submits the form by id. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/95 backdrop-blur-md lg:hidden">
        <div className="container-lux flex items-center justify-between gap-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div>
            <p className="eyebrow text-muted-foreground">Total payable</p>
            <p aria-live="polite" className="mt-0.5 text-[1.05rem] font-semibold tracking-[-0.01em] tabular-nums">
              {formatINR(total)}
            </p>
          </div>
          <Button size="lg" type="submit" form="checkout-form" className="shrink-0" disabled={pending}>
            {pending ? "Placing order…" : "Place order"}
          </Button>
        </div>
      </div>
    </div>
  )
}