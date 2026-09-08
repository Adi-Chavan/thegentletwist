/**
 * Checkout — the shared order contract.
 *
 * One field set, one rule set, one ledger. The storefront validates against
 * these rules so the customer sees a precise message on the exact field that
 * needs attention; the checkout function re-runs the very same rules on the
 * posted request — a client that skipped them (or a hand-rolled POST) is
 * rejected before a line is priced or a row is written.
 */

/** The customer fields an order carries, in ledger order. */
export const CHECKOUT_FIELDS = ["name", "email", "phone", "address", "city", "state", "pincode"] as const

export type CheckoutFieldKey = (typeof CHECKOUT_FIELDS)[number]

/** One field's ledger rule — its empty message and accepted shape. */
export interface CheckoutFieldRule {
  /** Message when the field is empty after trimming. */
  required: string
  /** Longest accepted length — a filled value past it is rejected, never
      truncated, so the ledger never stores a silent half-address. */
  max?: number
  /** Accepted shape — absent when any non-empty value is accepted. */
  pattern?: RegExp
  /** Message when a filled value fails the pattern — only read when a
      pattern exists. */
  invalid?: string
}

/** Message for a value past its field's max — shared, because the fix is
    the same whatever the field. */
const FIELD_TOO_LONG = "That's a little long for this field — please shorten it and try again."

export const CHECKOUT_FIELD_RULES: Record<CheckoutFieldKey, CheckoutFieldRule> = {
  name: { required: "Please tell us your name.", max: 80 },
  email: {
    required: "Please add your email so we can send your receipt.",
    max: 254,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    invalid: "That email doesn't look quite right — please check it.",
  },
  phone: {
    required: "Please add a phone number so the courier can reach you.",
    pattern: /^[\d\s()+-]{10,15}$/,
    invalid: "That phone number doesn't look right — digits and spaces, please.",
  },
  address: { required: "Please add the address where we should deliver.", max: 300 },
  city: { required: "Please tell us your city.", max: 80 },
  state: { required: "Please choose your state.", max: 80 },
  pincode: {
    required: "Please add your 6-digit PIN.",
    pattern: /^\d{6}$/,
    invalid: "A PIN code is exactly 6 digits — please check it.",
  },
}

/** Validates one field — the empty message, then the length cap, then the
    shape rule. Runs identically in the browser and on the server. */
export function validateCheckoutField(key: CheckoutFieldKey, value: string): string | null {
  const rule = CHECKOUT_FIELD_RULES[key]
  const trimmed = value.trim()
  if (trimmed === "") return rule.required
  if (rule.max !== undefined && trimmed.length > rule.max) return FIELD_TOO_LONG
  if (rule.pattern && !rule.pattern.test(trimmed)) return rule.invalid ?? "Please check this field and try again."
  return null
}

/** Re-runs every field rule server-side — the first problem message wins. */
export function validateCheckoutCustomer(record: Record<string, unknown>): string | null {
  for (const key of CHECKOUT_FIELDS) {
    const value = record[key]
    if (typeof value !== "string") return CHECKOUT_FIELD_RULES[key].required
    const problem = validateCheckoutField(key, value)
    if (problem) return problem
  }
  return null
}

/** Re-resolves a validated customer record into its stored shape — any
    surprise falls back to the empty form, never a client-provided value. */
export function readCheckoutCustomer(record: Record<string, unknown>): CheckoutFormValues {
  const field = (key: CheckoutFieldKey): string => {
    const value = record[key]
    return typeof value === "string" ? value : ""
  }
  return {
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    address: field("address"),
    city: field("city"),
    state: field("state"),
    pincode: field("pincode"),
  }
}

/* ---- The order contract — one shape shared by the checkout page, the
   server-side endpoint (`functions/api/checkout.ts`) and the ledger
   (`src/lib/sheets.ts`). This module stays dependency-free so every runtime
   can import it. ---- */

/** Cart guards — the endpoint re-checks both against the posted request. */
export const MAX_LINES = 30
export const MAX_QTY = 20

/** The customer block of an order — the CHECKOUT_FIELDS, in ledger order. */
export interface CheckoutCustomer {
  name: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  pincode: string
}

/** The form's value shape — the same seven fields. */
export type CheckoutFormValues = CheckoutCustomer

export const EMPTY_CHECKOUT_FORM: CheckoutFormValues = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
}

/** One priced order line — identity plus amounts resolved from the
    catalogue, never from the client. */
export interface CheckoutOrderItem {
  productId: string
  variantId: string
  slug: string
  name: string
  variantName: string
  unitPrice: number
  qty: number
  lineTotal: number
}

/** An accepted order — subtotal, shipping, discount and total recomputed
    server-side from the catalogue. `id` is the human-readable internal
    order id (TGT-<year>-<code>) produced by `internalOrderId`. */
export interface CheckoutOrder {
  id: string
  currency: "INR"
  items: CheckoutOrderItem[]
  subtotal: number
  shipping: number
  discount: number
  total: number
  delivery: "standard" | "express"
  promoApplied?: string
}

/** The payment hand-off — exactly the members Razorpay Checkout needs to
    open; the key secret never crosses this boundary. */
export interface CheckoutPayment {
  provider: "razorpay"
  orderId: string
  keyId: string
  amount: number
  currency: string
}

/** What the checkout page posts — identity and quantities only; every
    price is re-resolved server-side. attemptId is the page's stable id for
    one cart state, letting the endpoint dedupe a retried submission whose
    first response was lost. */
export interface CheckoutRequest {
  items: { productId: string; variantId: string; qty: number }[]
  customer: CheckoutFormValues
  delivery: "standard" | "express"
  payment: "upi" | "card"
  promo?: string
  attemptId?: string
}

/** What the endpoint answers — the priced order and, when keys are
    configured, the Razorpay hand-off. */
export interface CheckoutResponse {
  order: CheckoutOrder
  payment: CheckoutPayment | null
}

/* ---- Internal order id — human-readable, database-free ----

   There is no database, so a sequential counter (TGT-0001) would need
   shared mutable state that races under concurrent requests — a local
   counter is per-isolate, and a read-then-increment on the sheet is not
   atomic. Instead the id is derived deterministically from data that is
   already unique per order: the Razorpay order id when the gateway is
   configured, otherwise the request's own UUID seed.

   ponytail: 8 base32 chars = 40 bits, year-scoped — a duplicate needs a
   hash collision (~1e-12 per concurrent pair), not a counter race. A
   duplicate would be cosmetic only: the full Razorpay order id stays the
   ledger's authoritative key (sheet column N) and the row itself is the
   record. Widen the body if volumes ever justify it. ---- */

/* Crockford base32 — no I, L, O or U, so an id read out over the phone
   can't collapse into a lookalike. */
const ID_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"

/** Builds the internal order id — TGT-<year>-<8 chars> — from the first
    unique system identifier available. Deterministic: the same source
    always yields the same id, and no shared state is consulted, so
    concurrent requests cannot collide systematically. */
export async function internalOrderId(seed: string, paymentOrderId?: string): Promise<string> {
  const source = paymentOrderId ?? seed
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source)))
  let body = ""
  for (let i = 0; i < 8; i++) {
    /* 256 % 32 === 0 — no modulo bias. */
    body += ID_ALPHABET[digest[i] % 32]
  }
  return `TGT-${new Date().getFullYear()}-${body}`
}
