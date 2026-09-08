/**
 * Checkout — the server-side order endpoint (Cloudflare Pages Function).
 *
 * POST /api/checkout
 *
 * The storefront is untrusted here: every line is re-resolved against the
 * same catalogue the shop displays (`src/lib/catalogue.ts`), stock is
 * re-checked, the customer is re-validated with the shared rules
 * (`src/lib/checkout.ts`), and every amount — subtotal, shipping, discount,
 * total — is recomputed from those numbers. A client-provided price can
 * never reach an order.
 *
 * When RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are configured (Pages
 * environment variables, or `.dev.vars` under `wrangler pages dev`), a
 * Razorpay order is created server-side for the exact payable amount and
 * returned for the checkout hand-off — the browser only ever receives the
 * Razorpay order id and the publishable key id. Without them the order is
 * still accepted and `payment` is null — nothing is charged, which keeps
 * the flow usable while keys are pending.
 *
 * Gateway failures are deliberate: network errors, rejections and malformed
 * responses all return HTTP 502 with a customer-safe message, and are logged
 * with a status code only — never the credentials, the request or the body.
 * No order is reported as paid at this stage; payment confirmation is a
 * separate, verified step.
 *
 * Every accepted order is also written once to the studio's private Google
 * Sheet (`src/lib/sheets.ts` — a service account scoped to the Sheets API
 * alone, credentials bound as Pages environment variables). The ledger is
 * fail-safe: a write that fails answers 502 and confirms nothing, because a
 * row that was never written is an order the studio never saw.
 */

import {
  PROMO_CODES,
  discountFor,
  findCatalogueProduct,
  shippingFor,
  unitPrice,
  variantStock,
} from "../../src/lib/catalogue.ts"
import {
  MAX_LINES,
  MAX_QTY,
  internalOrderId,
  readCheckoutCustomer,
  validateCheckoutCustomer,
} from "../../src/lib/checkout.ts"
import type {
  CheckoutOrder,
  CheckoutOrderItem,
  CheckoutPayment,
  CheckoutResponse,
} from "../../src/lib/checkout.ts"
import { findAttempt, orderRow, PAYMENT_PAID, readSheetsConfig, writeOrderRow } from "../../src/lib/sheets.ts"
import type { SheetsConfig, SheetsEnv } from "../../src/lib/sheets.ts"

/** Pages environment — secrets are bound by the platform, never bundled. */
interface CheckoutEnv extends SheetsEnv {
  RAZORPAY_KEY_ID?: string
  RAZORPAY_KEY_SECRET?: string
  /** Extra hosts the checkout may be posted from — comma-separated, e.g.
      "thegentletwist.com,www.thegentletwist.com". Same-origin posts are
      always allowed without it. */
  ALLOWED_ORIGINS?: string
}

/** Hand-rolled Pages Function context — the runtime passes more, but these
    are the only two members this handler reads. */
interface FunctionContext {
  request: Request
  env: CheckoutEnv
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff" },
  })
}

const fail = (message: string, status = 400) => json({ error: message }, status)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/* ---- Abuse protection — hygiene, not authentication ----

   The webhook endpoint deliberately has none of this: Razorpay's servers
   POST without a browser Origin, and its authenticity is the HMAC
   signature. Here the gates keep browsers and naive bots from minting
   Razorpay orders or flooding the sheet.

   ponytail: the limiter is per-isolate — Cloudflare may run many isolates,
   so this caps each one, not the fleet. For a hard global cap add a WAF
   rate-limiting rule or Turnstile in the dashboard; no code dependency can
   do that honestly. ---- */

const WINDOW_MS = 15 * 60_000
const WINDOW_MAX = 10
const MAX_BODY_BYTES = 64 * 1024

/** Orders per IP per window — module-level, so it lives for the isolate's
    lifetime and bounds the Razorpay/Sheets cost one source can cause. */
const recentOrders = new Map<string, number[]>()

/** Sliding-window limiter — true when this IP has used up its window. */
function rateLimited(ip: string): boolean {
  const now = Date.now()
  const hits = (recentOrders.get(ip) ?? []).filter((at) => now - at < WINDOW_MS)
  if (hits.length >= WINDOW_MAX) {
    recentOrders.set(ip, hits)
    return true
  }
  hits.push(now)
  recentOrders.set(ip, hits)
  /* Memory bound — drop the oldest entry once the table grows unwieldy. */
  if (recentOrders.size > 10_000) {
    const oldest = recentOrders.keys().next().value
    if (oldest !== undefined) recentOrders.delete(oldest)
  }
  return false
}

/** Same-origin gate — allows this site's own posts, hosts listed in
    ALLOWED_ORIGINS, and Origin-less requests (non-browser clients). A
    cross-site browser post (a forged form on another site) carries the
    attacker's Origin and is refused. Hygiene only: a scripted client can
    spoof Origin, which is what the limiter and the server-side validation
    are for. */
function originAllowed(request: Request, env: CheckoutEnv): boolean {
  const origin = request.headers.get("origin")
  if (origin === null) return true
  let originHost: string
  try {
    originHost = new URL(origin).host
  } catch {
    return false
  }
  if (originHost === (request.headers.get("host") ?? "")) return true
  return (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter((host) => host !== "")
    .includes(originHost)
}

export async function onRequestPost({ request, env }: FunctionContext): Promise<Response> {
  /* Same-origin first — a cross-site browser post never reaches pricing. */
  if (!originAllowed(request, env)) {
    return fail("This request didn't come from the studio's site.", 403)
  }

  /* Then the per-IP window — each accepted order costs a Razorpay order
     and a ledger row, so one source cannot mint them freely. */
  if (rateLimited(request.headers.get("cf-connecting-ip") ?? "unknown")) {
    console.error("[checkout] rate limit hit — responding 429")
    return fail("That's a lot of orders in a short time — please wait a few minutes and try again.", 429)
  }

  /* Bound the parse — 30 items and 7 short fields never need 64 KB. */
  const declared = request.headers.get("content-length")
  if (declared !== null && Number(declared) > MAX_BODY_BYTES) {
    return fail("We couldn't read that request — please try again.", 413)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return fail("We couldn't read that request — please try again.")
  }
  if (!isRecord(body)) return fail("We couldn't read that request — please try again.")

  /* ---- Items — identity and quantity only; every price is looked up ---- */

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return fail("Your cart came through empty — add a piece and try again.")
  }
  if (body.items.length > MAX_LINES) {
    return fail("That's more pieces than one order can hold — please split it, or write to us.")
  }

  const seen = new Set<string>()
  const lines: CheckoutOrderItem[] = []

  for (const raw of body.items) {
    if (!isRecord(raw)) {
      return fail("We couldn't read an item in your cart — please refresh and try again.")
    }
    const { productId, variantId, qty } = raw
    if (typeof productId !== "string" || typeof variantId !== "string") {
      return fail("We couldn't read an item in your cart — please refresh and try again.")
    }
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return fail("Quantities must be between 1 and 20 per piece.")
    }
    const key = `${productId}::${variantId}`
    if (seen.has(key)) {
      return fail("Your cart has a repeated piece — please review it and try again.")
    }
    seen.add(key)

    const product = findCatalogueProduct(productId)
    const variant = product?.variants.find((v) => v.id === variantId)
    if (!product || !product.active || !variant) {
      return fail("One of these pieces is no longer offered — please review your cart.")
    }

    const stock = variantStock(product, variantId)
    if (stock === undefined || qty > stock) {
      return fail(
        `Only ${stock ?? 0} of ${product.name} remain in stock — please adjust your cart.`,
        409,
      )
    }

    const price = unitPrice(product, variantId)
    if (price === undefined) {
      return fail("One of these pieces is no longer offered — please review your cart.")
    }

    lines.push({
      productId,
      variantId,
      slug: product.slug,
      name: product.name,
      variantName: variant.name,
      unitPrice: price,
      qty,
      lineTotal: price * qty,
    })
  }

  /* ---- Customer — the shared field rules, re-run server-side ---- */

  if (!isRecord(body.customer)) return fail("Please fill in every delivery field.")
  const customerProblem = validateCheckoutCustomer(body.customer)
  if (customerProblem) return fail(customerProblem)
  const customer = readCheckoutCustomer(body.customer)

  /* ---- Delivery, payment method and promo ---- */

  const delivery = body.delivery
  if (delivery !== "standard" && delivery !== "express") {
    return fail("Choose standard or express delivery.")
  }

  const paymentMethod = body.payment
  if (paymentMethod !== "upi" && paymentMethod !== "card") {
    return fail("Choose UPI or card.")
  }

  let promo: string | undefined
  if (body.promo !== undefined) {
    if (typeof body.promo !== "string" || body.promo.trim() === "") {
      return fail("That promo code isn't one of ours — please remove it and try again.")
    }
    promo = body.promo.trim().toUpperCase()
    if (PROMO_CODES[promo] === undefined) {
      return fail("That promo code isn't one of ours — please remove it and try again.")
    }
  }

  /* ---- Pricing — recomputed here, never read from the client ---- */

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0)
  const shipping = shippingFor(subtotal, delivery)
  const discount = discountFor(subtotal, promo)
  const total = Math.max(0, subtotal + shipping - discount)

  /* A non-positive total means catalogue or promo data is broken — refuse
     rather than hand the gateway an amount it cannot accept. */
  if (total < 1) {
    return fail("The order total came out empty — please review your cart and try again.")
  }

  /* ---- Idempotency — a retried submission never mints a second order ---- */

  /* The browser sends a stable id per cart state. If the ledger already has
     it, the original order was accepted but its response was lost (flaky
     mobile network) — replay the original identity instead of creating a
     second Razorpay order and row. Sequential retries are deduped exactly;
     truly simultaneous posts could still race past this read, which the
     client's pending guard makes unreachable from the storefront. */
  const attemptId =
    typeof body.attemptId === "string" && body.attemptId !== "" && body.attemptId.length <= 64
      ? body.attemptId
      : ""

  /* The ledger config is read once, up front: it gates both the dedupe read
     and the recording write. Unconfigured stays the one quiet case — orders
     stand without a ledger (and then without dedupe). */
  let sheetsConfig: SheetsConfig | null
  try {
    sheetsConfig = readSheetsConfig(env)
  } catch {
    console.error("[checkout] google apps script config is incomplete — responding 502")
    return fail("The studio couldn't record this order — please try again in a moment.", 502)
  }
  if (sheetsConfig === null) {
    /* Visible in the Pages real-time logs — the ledger being off is the
       one case where an order stands without a sheet row. */
    console.log("[checkout] ledger off — order not recorded to the sheet")
  }

  if (sheetsConfig !== null && attemptId !== "") {
    try {
      const replay = await findAttempt(sheetsConfig, attemptId)
      if (replay !== null) {
        console.error(`[checkout] repeated attempt — replaying ${replay.orderId}`)
        const publishableKeyId = env.RAZORPAY_KEY_ID
        return json(
          {
            error: "This cart was already ordered — it's with the studio.",
            duplicate: true,
            orderId: replay.orderId,
            paid: replay.paymentStatus === PAYMENT_PAID,
            paymentId: replay.razorpayPaymentId,
            payment:
              replay.paymentStatus !== PAYMENT_PAID && replay.razorpayOrderId !== "" && publishableKeyId
                ? {
                    provider: "razorpay",
                    orderId: replay.razorpayOrderId,
                    keyId: publishableKeyId,
                    amount: replay.total * 100,
                    currency: "INR",
                  }
                : null,
          },
          409,
        )
      }
    } catch (error) {
      /* The ledger is configured, so an unreachable ledger means the order
         cannot be recorded — refuse before any payment order is minted.
         The Apps Script's error text is its own non-secret validation
         message (never the secret or the request body). */
      console.error(
        "[checkout] ledger dedupe read failed:",
        error instanceof Error ? error.message : error,
        "— responding 502",
      )
      return fail("The studio couldn't record this order — please try again in a moment.", 502)
    }
  }

  /* The request's own unique seed — a UUID, so no shared counter or sheet
     read-modify-write can race under concurrent requests. It rides to the
     gateway as the receipt and backs the order id when the gateway is off. */
  const seed = crypto.randomUUID()

  /* ---- Payment — a Razorpay order for the exact payable amount ---- */

  /* Created here, server-side, from the total computed above out of the
     catalogue — never from an amount the browser reported. The key secret
     exists only inside this request's Basic auth header; the response
     carries the Razorpay order id and the publishable key id — the two
     members Razorpay Checkout needs to open. */
  let razorpay: CheckoutPayment | null = null
  const keyId = env.RAZORPAY_KEY_ID
  const keySecret = env.RAZORPAY_KEY_SECRET
  if (keyId && keySecret) {
    try {
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        },
        /* A hung gateway must not hang the order — 10s and out. */
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          /* Paise — derived above from catalogue prices and quantities. */
          amount: total * 100,
          currency: "INR",
          receipt: seed,
          notes: { order_id: seed },
        }),
      })
      if (!res.ok) {
        /* Status only — never the request (it carries the secret) and never
           the response body. */
        console.error(`[checkout] razorpay rejected the order (status ${res.status})`)
        throw new Error("razorpay rejected the order")
      }
      const created = (await res.json()) as { id?: unknown }
      if (typeof created.id !== "string") {
        console.error("[checkout] razorpay response was missing the order id")
        throw new Error("razorpay order id missing")
      }
      razorpay = {
        provider: "razorpay",
        orderId: created.id,
        keyId,
        amount: total * 100,
        currency: "INR",
      }
    } catch {
      console.error("[checkout] razorpay order creation failed — responding 502")
      return fail("The payment gateway didn't respond — please try again in a moment.", 502)
    }
  }

  /* ---- Identity — the human order id, derived from unique system data ---- */

  /* From the gateway's own order id when the payment system is live, from
     the request's UUID seed otherwise — never from a shared counter. The
     sheet's Order ID column (A) stores it beside the Razorpay order id
     (N), which stays the ledger's authoritative key for the webhook. */
  const orderId = await internalOrderId(seed, razorpay?.orderId)

  const order: CheckoutOrder = {
    id: orderId,
    currency: "INR",
    items: lines,
    subtotal,
    shipping,
    discount,
    total,
    delivery,
    ...(promo ? { promoApplied: promo } : {}),
  }

  /* ---- Ledger — one row per accepted order in the studio's private sheet ---- */

  /* Fail-safe by contract: any failure — auth, network, rejection, malformed
     response — answers 502 and confirms nothing. Unconfigured is the one
     quiet case: with no Google credentials at all the ledger is simply off
     and the order still stands. A partially-configured environment throws
     out of readSheetsConfig — a misconfigured ledger must fail loudly, never
     silently drop rows. */
  if (sheetsConfig) {
    try {
      await writeOrderRow(sheetsConfig, orderRow(order, customer, razorpay, attemptId))
    } catch (error) {
      console.error(
        "[checkout] ledger append failed:",
        error instanceof Error ? error.message : error,
        "— responding 502",
      )
      return fail("The studio couldn't record this order — please try again in a moment.", 502)
    }
  }

  const response: CheckoutResponse = { order, payment: razorpay }
  return json(response)
}