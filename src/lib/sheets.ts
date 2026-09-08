import type { CheckoutCustomer, CheckoutOrder, CheckoutPayment } from "./checkout.ts"

/**
 * Google Sheets order log — the studio's ledger for checkout orders.
 *
 * SERVER-SIDE ONLY — imported exclusively by the checkout function
 * (`functions/api/checkout.ts`). It reads the service-account credentials
 * from the server environment and must never be imported from browser code;
 * nothing in the browser bundle references it.
 *
 * The service account is scoped to one spreadsheet and nothing more: the
 * OAuth scope requested is `https://www.googleapis.com/auth/spreadsheets` —
 * deliberately never a Drive scope — and the target sheet is the only
 * document shared with the account's email. The rest of Drive stays
 * invisible to the key.
 *
 * Privacy: the spreadsheet itself must be shared with exactly one grantee —
 * the service account's email (Editor) — and never with "Anyone with the
 * link". Customer names, phone numbers, emails and addresses live only in
 * this private sheet and the Razorpay dashboard: the site exposes no read
 * endpoint, no unauthenticated write path, and no page that shows one
 * customer another's data.
 *
 * Failure is fail-safe: every problem — auth, network, rejection, malformed
 * response — throws, and the checkout function answers 502 without
 * confirming anything. A row that was never written is an order the studio
 * never saw, so a throw must never reach the customer as success.
 */

/** The members this integration reads from the Pages environment. */
export interface SheetsEnv {
  GOOGLE_SA_EMAIL?: string
  GOOGLE_SA_PRIVATE_KEY?: string
  GOOGLE_SHEETS_ID?: string
  GOOGLE_SHEETS_TAB?: string
}

export interface SheetsConfig {
  /** Service-account email — the JSON key's `client_email`. */
  saEmail: string
  /** PKCS#8 private key PEM from the service-account JSON key. */
  saPrivateKey: string
  /** The spreadsheet's id — the long segment in its URL. */
  spreadsheetId: string
  /** The tab rows are appended to. */
  tab: string
}

/** Reads the sheet configuration — null when unconfigured (the log is off),
    a thrown error when partially configured: a misconfigured log must fail
    loudly, never silently drop rows. */
export function readSheetsConfig(env: SheetsEnv): SheetsConfig | null {
  const saEmail = env.GOOGLE_SA_EMAIL?.trim() ?? ""
  const saPrivateKey = env.GOOGLE_SA_PRIVATE_KEY?.trim() ?? ""
  const spreadsheetId = env.GOOGLE_SHEETS_ID?.trim() ?? ""
  const provided = [saEmail, saPrivateKey, spreadsheetId].filter((v) => v !== "").length
  if (provided === 0) return null
  if (provided < 3) throw new Error("google sheets config is incomplete")
  return { saEmail, saPrivateKey, spreadsheetId, tab: env.GOOGLE_SHEETS_TAB?.trim() || "Orders" }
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

/* ---- Service-account auth + the Sheets REST calls (no SDK, no deps) ---- */

const TOKEN_URL = "https://oauth2.googleapis.com/token"
/* Sheets API only — never Drive. */
const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets"
const API = "https://sheets.googleapis.com/v4/spreadsheets"
const TIMEOUT_MS = 10_000

const b64url = (data: Uint8Array): string => {
  let binary = ""
  for (const byte of data) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

/** Decodes the PEM's base64 body — tolerating the escaped newlines that
    environment-variable storage introduces. */
function privateKeyBytes(pem: string): Uint8Array<ArrayBuffer> {
  const body = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "")
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
}

/** Signs an RS256 JWT with the service-account key (WebCrypto — no
    dependencies) and exchanges it for a short-lived access token scoped to
    the Sheets API. */
async function accessToken(config: SheetsConfig): Promise<string> {
  const enc = new TextEncoder()
  const now = Math.floor(Date.now() / 1000)
  const encode = (value: object) => b64url(enc.encode(JSON.stringify(value)))
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: config.saEmail,
    aud: TOKEN_URL,
    scope: SHEETS_SCOPE,
    iat: now,
    exp: now + 3600,
  })}`
  const key = await crypto.subtle.importKey(
    "pkcs8",
    privateKeyBytes(config.saPrivateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned))
  const assertion = `${unsigned}.${b64url(new Uint8Array(signature))}`

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`google token endpoint responded ${res.status}`)
  const token = (await res.json()) as { access_token?: unknown }
  if (typeof token.access_token !== "string") throw new Error("google token response missing access_token")
  return token.access_token
}

/** Applies the two status dropdowns — Payment Status (column P) and Order
    Status (column Q), rows 2 down — so the client's manual editing stays
    inside the agreed vocabularies. Runs once, alongside the header row.
    Best-effort by design: dropdowns are editing comfort, and an order must
    never fail over cosmetics — a failure is logged and skipped. */
async function applyStatusDropdowns(token: string, config: SheetsConfig): Promise<void> {
  try {
    const meta = await fetch(`${API}/${config.spreadsheetId}?fields=sheets.properties`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!meta.ok) throw new Error(`google sheets metadata responded ${meta.status}`)
    const book = (await meta.json()) as {
      sheets?: { properties?: { sheetId?: unknown; title?: unknown } }[]
    }
    const sheet = book.sheets?.find((entry) => entry.properties?.title === config.tab)
    const sheetId = sheet?.properties?.sheetId
    if (typeof sheetId !== "number") throw new Error("google sheets tab not found")

    /* Column indexes: P = 15, Q = 16 (zero-based); row 1 stays header. */
    const dropdown = (column: number, values: readonly string[]) => ({
      setDataValidation: {
        range: { sheetId, startRowIndex: 1, startColumnIndex: column, endColumnIndex: column + 1 },
        rule: {
          condition: { type: "ONE_OF_LIST", values: values.map((value) => ({ userEnteredValue: value })) },
          showCustomUi: true,
          strict: true,
        },
      },
    })
    const res = await fetch(`${API}/${config.spreadsheetId}:batchUpdate`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        requests: [dropdown(15, PAYMENT_STATUSES), dropdown(16, ORDER_STATUSES)],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`google sheets validation responded ${res.status}`)
  } catch (error) {
    console.error("[sheets] status dropdowns could not be applied — continuing:", error)
  }
}

/** Writes the header row when the tab's first row is empty — the ledger
    initialises itself on its first order. */
async function ensureHeaders(token: string, config: SheetsConfig): Promise<void> {
  const tab = encodeURIComponent(config.tab)
  const read = await fetch(`${API}/${config.spreadsheetId}/values/${tab}!1:1`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!read.ok) throw new Error(`google sheets read responded ${read.status}`)
  const sheet = (await read.json()) as { values?: unknown }
  const first = Array.isArray(sheet.values) ? sheet.values[0] : undefined
  if (Array.isArray(first) && first.some((cell) => typeof cell === "string" && cell.trim() !== "")) return

  const write = await fetch(`${API}/${config.spreadsheetId}/values/${tab}!A1?valueInputOption=RAW`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ values: [ORDER_HEADERS] }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!write.ok) throw new Error(`google sheets header write responded ${write.status}`)
  await applyStatusDropdowns(token, config)
}

/** Appends the order row. RAW input — customer-provided text is stored
    literally and can never execute as a spreadsheet formula. */
async function appendRow(token: string, config: SheetsConfig, row: (string | number)[]): Promise<void> {
  const res = await fetch(
    `${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ values: [row] }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  )
  if (!res.ok) throw new Error(`google sheets append responded ${res.status}`)
  const done = (await res.json()) as { updates?: { updatedRows?: unknown } }
  const updated = done.updates?.updatedRows
  if (typeof updated !== "number" || updated < 1) throw new Error("google sheets append reported no rows")
}

/** Writes one order row — creating the header row on first use. Throws on
    any failure; the caller must answer a throw with a 502 and confirm
    nothing. */
export async function writeOrderRow(config: SheetsConfig, row: (string | number)[]): Promise<void> {
  const token = await accessToken(config)
  await ensureHeaders(token, config)
  await appendRow(token, config, row)
}

/** What marking a payment achieved: the row moved to Paid, was already
    Paid (an idempotent re-delivery), or carries no such Razorpay order id. */
export type MarkPaidResult = "updated" | "already-paid" | "missing"

/** What marking a failed attempt achieved: the Draft row moved to Failed,
    was skipped (the row already carries a decided status — a captured
    payment always outranks one that bounced), or no such Razorpay order id. */
export type MarkFailedResult = "failed" | "skipped" | "missing"

/** Locates the ledger row that carries a Razorpay order id — its 1-based
    row number and current payment status. The ledger's Razorpay columns:
    N = order id, O = payment id, P = payment status. One read; trailing
    empty cells may trim, so every cell is read defensively. */
async function findPaymentRow(
  token: string,
  config: SheetsConfig,
  razorpayOrderId: string,
): Promise<{ rowNumber: number; paymentStatus: string } | null> {
  const read = await fetch(`${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!N1:P`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!read.ok) throw new Error(`google sheets read responded ${read.status}`)
  const sheet = (await read.json()) as { values?: unknown }
  const rows = Array.isArray(sheet.values) ? sheet.values : []
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    if (!Array.isArray(row)) continue
    if (String(row[0] ?? "") !== razorpayOrderId) continue
    return { rowNumber: i + 1, paymentStatus: String(row[2] ?? "") }
  }
  return null
}

/** Writes one row's payment cells (O = payment id, P = payment status).
    Absolute values, never increments — racing re-deliveries converge on
    the same cells. Never touches column Q: Order Status belongs to the
    studio's manual editing and is always preserved. */
async function writeStatusCells(
  token: string,
  config: SheetsConfig,
  rowNumber: number,
  razorpayPaymentId: string,
  paymentStatus: (typeof PAYMENT_STATUSES)[number],
): Promise<void> {
  const write = await fetch(
    `${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!O${rowNumber}:P${rowNumber}?valueInputOption=RAW`,
    {
      method: "PUT",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ values: [[razorpayPaymentId, paymentStatus]] }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  )
  if (!write.ok) throw new Error(`google sheets update responded ${write.status}`)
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
  const token = await accessToken(config)
  const found = await findPaymentRow(token, config, razorpayOrderId)
  if (found === null) return "missing"
  if (found.paymentStatus === PAYMENT_PAID) return "already-paid"
  await writeStatusCells(token, config, found.rowNumber, razorpayPaymentId, PAYMENT_PAID)
  return "updated"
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
  const token = await accessToken(config)
  const found = await findPaymentRow(token, config, razorpayOrderId)
  if (found === null) return "missing"
  if (found.paymentStatus !== PAYMENT_DRAFT) return "skipped"
  await writeStatusCells(token, config, found.rowNumber, "", PAYMENT_FAILED)
  return "failed"
}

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
    original order instead of minting a second one. Ledger columns:
    A = order id, M = total, N/O = razorpay ids, P = payment status,
    S = attempt id. */
export async function findAttempt(config: SheetsConfig, attemptId: string): Promise<AttemptReplay | null> {
  const token = await accessToken(config)
  const read = await fetch(`${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!A1:S`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!read.ok) throw new Error(`google sheets read responded ${read.status}`)
  const sheet = (await read.json()) as { values?: unknown }
  const rows = Array.isArray(sheet.values) ? sheet.values : []
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    if (!Array.isArray(row)) continue
    if (String(row[18] ?? "") !== attemptId) continue
    return {
      orderId: String(row[0] ?? ""),
      total: Number(row[12] ?? 0),
      razorpayOrderId: String(row[13] ?? ""),
      razorpayPaymentId: String(row[14] ?? ""),
      paymentStatus: String(row[15] ?? ""),
    }
  }
  return null
}