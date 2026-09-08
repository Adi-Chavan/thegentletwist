import type { CheckoutCustomer, CheckoutOrder, CheckoutPayment } from "./checkout.ts"

/**
 * Google Apps Script order ledger — the studio's ledger for checkout orders.
 *
 * SERVER-SIDE ONLY — imported exclusively by the two API functions
 * (`functions/api/checkout.ts`, `functions/api/webhooks/razorpay.ts`). It
 * must never be imported from browser code; nothing in the browser bundle
 * references it.
 *
 * Architecture: the private Orders spreadsheet lives in the studio's own
 * Drive. A Google Apps Script Web App (`Code.gs`, deployed "Execute as Me")
 * runs as the spreadsheet's owner, so the sheet is shared with nobody — not
 * even a service account. This module talks only to that Web App's `/exec`
 * endpoint: every request is a POST whose JSON body carries the action, the
 * fields and the shared secret (over HTTPS — never in the URL, never
 * logged, never exposed to the browser). The secret must be set to the same
 * value on both sides: `GOOGLE_SCRIPT_SECRET` here, the script's `SECRET`
 * Script Property there.
 *
 * Privacy: customer names, phone numbers, emails and addresses live only in
 * this private sheet and the Razorpay dashboard: the site exposes no read
 * endpoint, no unauthenticated write path, and no page that shows one
 * customer another's data.
 *
 * Failure is fail-safe: every problem — network, rejection, malformed
 * response — throws, and the calling function answers 502 without
 * confirming anything. A row that was never written is an order the studio
 * never saw, so a throw must never reach the customer as success.
 */

/** The members this integration reads from the Pages environment. */
export interface SheetsEnv {
  /** The Apps Script Web App's `/exec` URL (Code.gs, step 5). */
  GOOGLE_SCRIPT_URL?: string
  /** The shared secret — must match the script's `SECRET` Script Property. */
  GOOGLE_SCRIPT_SECRET?: string
}

export interface SheetsConfig {
  /** The Web App's `/exec` URL. */
  scriptUrl: string
  /** The shared secret — travels inside the POST body only. */
  scriptSecret: string
}

/** Reads the ledger configuration — null when unconfigured (the ledger is
    off), a thrown error when partially configured: a misconfigured ledger
    must fail loudly, never silently drop rows. */
export function readSheetsConfig(env: SheetsEnv): SheetsConfig | null {
  const scriptUrl = env.GOOGLE_SCRIPT_URL?.trim() ?? ""
  const scriptSecret = env.GOOGLE_SCRIPT_SECRET?.trim() ?? ""
  if (scriptUrl === "" && scriptSecret === "") return null
  if (scriptUrl === "" || scriptSecret === "") throw new Error("google apps script config is incomplete")
  return { scriptUrl, scriptSecret }
}

/* ---- The two status vocabularies ----

   Payment Status (column P) is system-controlled: checkout writes Draft,
   the verified webhook writes Paid or Failed, and Refunded is applied by
   hand only after a refund is processed in the Razorpay dashboard. Order
   Status (column Q) belongs to the studio alone: the system writes Placed
   once at checkout and never touches it again — Packed, Shipped, Delivered
   and Cancelled are the client's manual edits and are always preserved.
   Neither column is reachable from the browser: there is no read endpoint
   and no unauthenticated write path. ---- */
export const PAYMENT_STATUSES = ["Draft", "Paid", "Failed", "Refunded"] as const
export const ORDER_STATUSES = ["Placed", "Packed", "Shipped", "Delivered", "Cancelled"] as const

export const PAYMENT_DRAFT = PAYMENT_STATUSES[0]
export const PAYMENT_PAID = PAYMENT_STATUSES[1]
export const PAYMENT_FAILED = PAYMENT_STATUSES[2]
export const ORDER_PLACED = ORDER_STATUSES[0]

/** The ledger's first row — written once, on the very first order. */
export const ORDER_HEADERS = [
  "Order ID",
  "Timestamp",
  "Customer",
  "Phone",
  "Email",
  "Delivery Address",
  "Product Details",
  "Quantity",
  "Subtotal",
  "Shipping",
  "Discount",
  "Promo",
  "Total",
  "Razorpay Order ID",
  "Razorpay Payment ID",
  "Payment Status",
  "Order Status",
  "Tracking Number",
  "Attempt ID",
]

/** Builds the ledger row for one order — one cell per ORDER_HEADERS column.
    The payment id stays empty until the payment is verified, the tracking
    number until the piece ships, and the attempt id is the browser's
    per-cart id the endpoint dedupes retries against. */
export function orderRow(
  order: CheckoutOrder,
  customer: CheckoutCustomer,
  payment: CheckoutPayment | null,
  attemptId = "",
): (string | number)[] {
  const address = [customer.address, customer.city, customer.state, customer.pincode]
    .filter((part) => part.trim() !== "")
    .join(", ")
  return [
    order.id,
    new Date().toISOString(),
    customer.name,
    customer.phone,
    customer.email,
    address,
    order.items.map((l) => `${l.qty} × ${l.name} (${l.variantName})`).join("; "),
    order.items.reduce((sum, l) => sum + l.qty, 0),
    order.subtotal,
    order.shipping,
    order.discount,
    order.promoApplied ?? "",
    order.total,
    payment?.orderId ?? "",
    "",
    PAYMENT_DRAFT,
    ORDER_PLACED,
    "",
    attemptId,
  ]
}

/* ---- The Apps Script client (no SDK, no dependencies) ---- */

const TIMEOUT_MS = 10_000

/** POSTs one action to the Web App. The shared secret travels inside the
    JSON body over HTTPS — never in the URL, never logged. The script
    answers JSON: `{ ok: true, result }` or `{ ok: false, error }`. */
async function callScript<T>(
  config: SheetsConfig,
  action: string,
  fields: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(config.scriptUrl, {
    method: "POST",
    headers: { "content-type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret: config.scriptSecret, action, ...fields }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (res.ok) {
    /* Apps Script answers JSON for handled requests; an HTML page here
       means the Web App is misdeployed (wrong URL or access setting). */
    const text = await res.text()
    try {
      const done = JSON.parse(text) as { ok?: unknown; error?: unknown; result?: unknown }
      if (done.ok !== true) {
        throw new Error(`apps script rejected ${action}: ${String(done.error ?? "unknown")}`)
      }
      return done.result as T
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`apps script returned a non-JSON response (${text.length} chars)`)
      }
      throw error
    }
  }
  throw new Error(`apps script ${action} responded ${res.status}`)
}

/** Writes one order row — the script creates the header row and the two
    status dropdowns on first use. Throws on any failure; the caller must
    answer a throw with a 502 and confirm nothing. */
export async function writeOrderRow(config: SheetsConfig, row: (string | number)[]): Promise<void> {
  await callScript(config, "append", { row })
}

/** What marking a payment achieved: the row moved to Paid, was already
    Paid (an idempotent re-delivery), or carries no such Razorpay order id. */
export type MarkPaidResult = "updated" | "already-paid" | "missing"

/** What marking a failed attempt achieved: the Draft row moved to Failed,
    was skipped (the row already carries a decided status — a captured
    payment always outranks one that bounced), or no such Razorpay order id. */
export type MarkFailedResult = "failed" | "skipped" | "missing"

/** What the endpoint needs to replay an order whose response was lost: the
    order's identity, its payable amount and the payment hand-off state. */
export interface AttemptReplay {
  orderId: string
  total: number
  razorpayOrderId: string
  razorpayPaymentId: string
  paymentStatus: string
}

/** Finds a ledger row by its Attempt ID — the browser's per-cart id. A hit
    means this exact cart was already accepted; the endpoint replays the
    original order instead of minting a second one. Returns null when the
    attempt id is unknown. */
export async function findAttempt(config: SheetsConfig, attemptId: string): Promise<AttemptReplay | null> {
  const replay = await callScript<AttemptReplay | null>(config, "findAttempt", { attemptId })
  if (replay === null || typeof replay !== "object") return null
  return {
    orderId: String(replay.orderId ?? ""),
    total: Number(replay.total ?? 0),
    razorpayOrderId: String(replay.razorpayOrderId ?? ""),
    razorpayPaymentId: String(replay.razorpayPaymentId ?? ""),
    paymentStatus: String(replay.paymentStatus ?? ""),
  }
}

/** Marks one order's payment as Paid — the webhook's authoritative
    confirmation. Locates the row by the Razorpay order id written at
    checkout, then records the Razorpay payment id and flips the payment
    status from Draft to Paid.

    Idempotent: a re-delivery finds the row already Paid and leaves it
    untouched. "missing" is permanent (a retry cannot create a row); every
    other failure throws — the webhook must answer a throw with 502 so
    Razorpay retries. */
export async function markOrderPaid(
  config: SheetsConfig,
  razorpayOrderId: string,
  razorpayPaymentId: string,
): Promise<MarkPaidResult> {
  const done = await callScript<MarkPaidResult>(config, "markPaid", { razorpayOrderId, razorpayPaymentId })
  const result = String(done ?? "")
  if (result === "updated" || result === "already-paid" || result === "missing") return result
  throw new Error(`apps script markPaid returned an unexpected result: ${result}`)
}

/** Marks one order's payment as Failed — a payment.failed delivery. Only a
    Draft row moves to Failed: a captured payment always outranks an attempt
    that bounced, and a later capture on the same order still lands Paid
    (markOrderPaid only skips rows already Paid). Idempotent and fail-soft
    on the same terms as markOrderPaid. */
export async function markPaymentFailed(
  config: SheetsConfig,
  razorpayOrderId: string,
): Promise<MarkFailedResult> {
  const done = await callScript<MarkFailedResult>(config, "markFailed", { razorpayOrderId })
  const result = String(done ?? "")
  if (result === "failed" || result === "skipped" || result === "missing") return result
  throw new Error(`apps script markFailed returned an unexpected result: ${result}`)
}
