/**
 * Razorpay webhook — the authoritative payment confirmation (Cloudflare
 * Pages Function).
 *
 * POST /api/webhooks/razorpay
 *
 * Razorpay signs every delivery with the webhook secret as an HMAC-SHA256
 * of the raw body, sent in `x-razorpay-signature`. The secret lives only in
 * the Pages environment (`RAZORPAY_WEBHOOK_SECRET`) — set in the dashboard
 * with "payment.captured" selected, or locally in `.dev.vars`.
 *
 * Trust order is strict: the signature is verified over the raw request
 * bytes BEFORE anything is parsed or believed. An invalid or missing
 * signature answers 400 with the Google Sheet untouched. After a verified
 * `payment.captured`, the matching ledger row (found by the Razorpay order
 * id written at checkout) is moved from Payment Status Draft to Paid and
 * the Razorpay payment id is recorded — idempotently, so Razorpay's
 * re-deliveries converge on the same cells and never duplicate rows.
 *
 * This endpoint — never the browser's payment callback — is the only thing
 * that marks an order Paid. The frontend handler is customer-facing UX.
 *
 * Handled events (enable both in the Razorpay dashboard's webhook settings):
 * - payment.captured → the row's Payment Status moves Draft → Paid and the
 *   Razorpay payment id is recorded — idempotently, so re-deliveries
 *   converge on the same cells and never duplicate rows.
 * - payment.failed → a still-Draft row moves to Failed so the studio can
 *   follow up; a captured payment always outranks a bounced attempt, and
 *   this handler never overwrites Paid.
 * Any other event is acknowledged unmodified.
 *
 * Responses: 200 = accepted (updated, already decided, ignored event, or a
 * permanent no-row case — a retry cannot fix it); 400 = bad signature or
 * malformed body; 503 = the webhook secret or the ledger is unconfigured;
 * 502 = a transient ledger failure Razorpay should retry.
 */

import { markOrderPaid, markPaymentFailed, readSheetsConfig } from "../../../src/lib/sheets.ts"
import type { SheetsEnv } from "../../../src/lib/sheets.ts"

/** Pages environment — secrets are bound by the platform, never bundled. */
interface WebhookEnv extends SheetsEnv {
  RAZORPAY_WEBHOOK_SECRET?: string
}

/** Hand-rolled Pages Function context — the runtime passes more, but these
    are the only two members this handler reads. */
interface FunctionContext {
  request: Request
  env: WebhookEnv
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

/** Hex HMAC-SHA256 of the raw bytes — Razorpay's signature scheme. */
export async function webhookSignature(body: Uint8Array<ArrayBuffer>, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const mac = await crypto.subtle.sign("HMAC", key, body)
  return [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

/** Length-independent, early-exit-free comparison — a mismatch costs the
    same time as a match, so response timing leaks nothing about the
    expected signature. */
export function signaturesMatch(provided: string, expected: string): boolean {
  if (provided.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i)
  }
  return diff === 0
}

/** Extracts the payment entity both handled events carry. */
function paymentEntity(payload: Record<string, unknown>): { paymentId: string; razorpayOrderId: string } | null {
  const wrapper = isRecord(payload.payload) ? payload.payload.payment : undefined
  const entity = isRecord(wrapper) ? wrapper.entity : undefined
  const paymentId = isRecord(entity) ? entity.id : undefined
  const razorpayOrderId = isRecord(entity) ? entity.order_id : undefined
  if (typeof paymentId !== "string" || typeof razorpayOrderId !== "string") return null
  return { paymentId, razorpayOrderId }
}

export async function onRequestPost({ request, env }: FunctionContext): Promise<Response> {
  const secret = env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!secret) {
    /* Fail closed — an unverifiable delivery must never touch the ledger. */
    console.error("[webhook] RAZORPAY_WEBHOOK_SECRET is not configured — rejecting")
    return fail("Webhook is not configured.", 503)
  }

  /* Verify over the raw bytes — re-serialised JSON can differ by a space. */
  const raw = new Uint8Array(await request.arrayBuffer())
  const provided = request.headers.get("x-razorpay-signature") ?? ""
  const expected = await webhookSignature(raw, secret)
  if (!provided || !signaturesMatch(provided, expected)) {
    console.error("[webhook] razorpay signature mismatch — rejected, sheet untouched")
    return fail("Invalid signature.", 400)
  }

  /* Signed, therefore trusted — parse only now. */
  let payload: unknown
  try {
    payload = JSON.parse(new TextDecoder().decode(raw))
  } catch {
    console.error("[webhook] razorpay body was not JSON")
    return fail("Malformed payload.", 400)
  }
  if (!isRecord(payload)) return fail("Malformed payload.", 400)

  const eventId = typeof payload.id === "string" ? payload.id : "unknown"

  /* Captured payments confirm an order (Draft → Paid); failed attempts mark
     a still-Draft row Failed so the studio can follow up. Anything else is
     acknowledged unmodified so Razorpay does not retry it. */
  if (payload.event !== "payment.captured" && payload.event !== "payment.failed") {
    console.log(`[webhook] ignored event ${payload.event ?? "(none)"} (${eventId})`)
    return json({ ok: true })
  }
  const payment = paymentEntity(payload)
  if (payment === null) {
    console.error(`[webhook] ${String(payload.event)} payload was malformed (${eventId})`)
    return fail("Malformed payload.", 400)
  }

  /* ---- Ledger — Draft → Paid for the row that carries this order id ---- */

  let sheetsConfig
  try {
    sheetsConfig = readSheetsConfig(env)
  } catch {
    console.error(`[webhook] google apps script config is incomplete (${eventId})`)
    return fail("Order ledger is misconfigured.", 503)
  }
  if (!sheetsConfig) {
    console.error(`[webhook] order ledger is unconfigured — cannot confirm payment (${eventId})`)
    return fail("Order ledger is not configured.", 503)
  }

  try {
    const result =
      payload.event === "payment.captured"
        ? await markOrderPaid(sheetsConfig, payment.razorpayOrderId, payment.paymentId)
        : await markPaymentFailed(sheetsConfig, payment.razorpayOrderId)
    if (result === "missing") {
      /* Permanent — a retry cannot create the row; say so and log it. */
      console.error(
        `[webhook] no ledger row carries razorpay order ${payment.razorpayOrderId} (${eventId})`,
      )
    } else {
      console.log(
        `[webhook] ${String(payload.event)} for ${payment.razorpayOrderId}: ${result} (${eventId})`,
      )
    }
    return json({ ok: true, result })
  } catch (error) {
    /* Transient (auth, network, apps script 5xx) — 502 makes Razorpay retry.
       The Apps Script's error text is its own non-secret validation message
       (never the secret or the request body). */
    console.error(
      `[webhook] ledger update failed:`,
      error instanceof Error ? error.message : error,
      `— responding 502 for retry (${eventId})`,
    )
    return fail("The order ledger didn't respond — please retry.", 502)
  }
}
