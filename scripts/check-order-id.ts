/**
 * Self-check for internalOrderId — the database-free human order id.
 *
 * Run: node scripts/check-order-id.ts
 *
 * Asserts the format (TGT-<year>-<8 Crockford chars>), determinism (same
 * source, same id), source sensitivity (razorpay id wins over the seed;
 * different sources differ) and burst uniqueness (2,000 concurrent-style
 * derivations from unique sources produce no duplicates).
 */
import { internalOrderId } from "../src/lib/checkout.ts"

let failures = 0
function check(name: string, condition: boolean): void {
  if (!condition) {
    failures++
    console.error(`FAIL: ${name}`)
  } else {
    console.log(`ok: ${name}`)
  }
}

const currentYear = new Date().getFullYear()
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"

/* Format — razorpay source. */
const fromRazorpay = await internalOrderId("seed-1", "order_Gk2M12wYbbN83p")
check(
  `format ${fromRazorpay}`,
  new RegExp(`^TGT-${currentYear}-[0-9A-HJ-NP-TV-Z]{8}$`).test(fromRazorpay),
)

/* Determinism — same source, same id. */
check("deterministic", (await internalOrderId("seed-1", "order_Gk2M12wYbbN83p")) === fromRazorpay)

/* Source sensitivity — the gateway id wins over the seed; distinct sources differ. */
check(
  "razorpay id preferred over seed",
  (await internalOrderId("seed-2", "order_Gk2M12wYbbN83p")) === fromRazorpay,
)
check(
  "distinct razorpay ids differ",
  (await internalOrderId("seed-1", "order_OtherId99")) !== fromRazorpay,
)

/* Fallback — no gateway configured: the seed alone yields a valid id. */
const fromSeed = await internalOrderId("3f8a2b1c-9d4e-4f0a-8b7c-1d2e3f4a5b6c")
check(
  `fallback format ${fromSeed}`,
  new RegExp(`^TGT-${currentYear}-[0-9A-HJ-NP-TV-Z]{8}$`).test(fromSeed),
)

/* Burst — 2,000 derivations from unique sources, zero duplicates. */
const seen = new Set<string>()
for (let i = 0; i < 2000; i++) {
  seen.add(await internalOrderId(`seed-${i}`, `order_BurstTest${i}`))
}
check("2000 unique derivations, no duplicates", seen.size === 2000)

if (failures > 0) {
  console.error(`${failures} check(s) failed`)
  process.exit(1)
}
console.log("all order-id checks passed")
