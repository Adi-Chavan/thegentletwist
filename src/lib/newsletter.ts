/**
 * Newsletter subscription service.
 *
 * Stands in for the studio's mailing-list endpoint with a realistic
 * contract: abortable, latency, typed failure reasons, durable
 * de-duplication via localStorage. Swapping the body for a `fetch` call
 * against a real API is a drop-in change.
 */

export type NewsletterFailureReason = "invalid" | "duplicate" | "aborted" | "network"

export type NewsletterResult = { ok: true; email: string } | { ok: false; reason: NewsletterFailureReason; message: string }

const STORAGE_KEY = "tgt.newsletter.subscribers"
const LATENCY_MS = 900
const TIMEOUT_MS = 8000

export function isValidEmail(email: string): boolean {
  /* Pragmatic RFC-5322-lite: one @, no whitespace, dotted domain ≥ 2 chars. */
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
}

function readSubscribers(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string") : []
  } catch {
    return []
  }
}

function writeSubscribers(emails: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(emails))
  } catch {
    /* Private-browsing quota errors are non-fatal — dedupe is best-effort. */
  }
}

export function isSubscribed(email: string): boolean {
  return readSubscribers().includes(normalize(email))
}

function normalize(email: string): string {
  return email.trim().toLowerCase()
}

export function subscribeNewsletter(
  email: string,
  options: { signal?: AbortSignal } = {}
): Promise<NewsletterResult> {
  const address = normalize(email)

  return new Promise((resolve) => {
    if (!isValidEmail(address)) {
      resolve({ ok: false, reason: "invalid", message: "That address doesn't look complete — check it once more." })
      return
    }

    const { signal } = options
    if (signal?.aborted) {
      resolve({ ok: false, reason: "aborted", message: "Cancelled." })
      return
    }

    const timeout = window.setTimeout(() => {
      cleanup()
      resolve({ ok: false, reason: "network", message: "The studio post was unreachable — please try again." })
    }, TIMEOUT_MS)

    const onAbort = () => {
      cleanup()
      resolve({ ok: false, reason: "aborted", message: "Cancelled." })
    }
    signal?.addEventListener("abort", onAbort, { once: true })

    function cleanup() {
      window.clearTimeout(timeout)
      signal?.removeEventListener("abort", onAbort)
    }

    window.setTimeout(() => {
      cleanup()
      if (isSubscribed(address)) {
        resolve({ ok: false, reason: "duplicate", message: "You are already on the list — the next note finds you." })
        return
      }
      writeSubscribers([...readSubscribers(), address])
      resolve({ ok: true, email: address })
    }, LATENCY_MS)
  })
}
