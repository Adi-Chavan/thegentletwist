/**
 * Self-check for the Razorpay webhook's signature boundary — the one piece
 * that must never be wrong. Run: `node scripts/check-webhook-signature.ts`
 *
 * Signs a payload with node:crypto — an implementation independent of the
 * endpoint's WebCrypto path — then asserts the endpoint accepts a genuine
 * signature and rejects tampered bodies, wrong secrets and malformed
 * signature strings.
 */
import { createHmac } from "node:crypto"
import { signaturesMatch, webhookSignature } from "../functions/api/webhooks/razorpay.ts"

let failures = 0
const assert = (name: string, ok: boolean): void => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}`)
  if (!ok) failures++
}

const secret = "test-webhook-secret"
const body = JSON.stringify({
  event: "payment.captured",
  payload: { payment: { entity: { id: "pay_TEST", order_id: "order_TEST" } } },
})
const raw = new TextEncoder().encode(body)

/* What Razorpay would send (node:crypto, independent of the endpoint). */
const razorpaySigned = createHmac("sha256", secret).update(body).digest("hex")

const computed = await webhookSignature(raw, secret)
assert("computed signature matches node's HMAC-SHA256", computed === razorpaySigned)
assert("genuine signature accepted", signaturesMatch(razorpaySigned, computed))

const tampered = await webhookSignature(new TextEncoder().encode(`${body} `), secret)
assert("tampered body rejected", !signaturesMatch(razorpaySigned, tampered))

const wrongSecret = await webhookSignature(raw, "another-secret")
assert("wrong secret rejected", !signaturesMatch(razorpaySigned, wrongSecret))

assert("uppercase hex rejected", !signaturesMatch(razorpaySigned.toUpperCase(), computed))
assert("truncated signature rejected", !signaturesMatch(razorpaySigned.slice(0, 32), computed))
assert("empty signature rejected", !signaturesMatch("", computed))

if (failures > 0) {
  console.error(`${failures} check(s) failed`)
  process.exitCode = 1
} else {
  console.log("all webhook signature checks passed")
}
