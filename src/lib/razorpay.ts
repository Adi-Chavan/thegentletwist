/**
 * Razorpay Checkout — the browser side of the payment hand-off.
 *
 * Loads `checkout.razorpay.com/v1/checkout.js` on demand (once) and types
 * just enough of its surface to open a payment. The browser only ever
 * touches what the checkout endpoint already returned: the publishable key
 * id, the server-created order id and the server-computed amount. Nothing
 * here reports a payment as confirmed — the handler is customer-facing UX;
 * verification belongs to the server-side Razorpay webhook.
 */

/** What Razorpay Checkout returns on a successful payment. The signature is
    displayed as a reference only — never verified or sent anywhere from the
    browser; the webhook is the sole confirmation path. */
export interface RazorpayPaymentSuccess {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

/** What the `payment.failed` event carries. */
export interface RazorpayPaymentError {
  code: string
  description: string
  source?: string
  step?: string
  reason?: string
  metadata?: { order_id?: string; payment_id?: string }
}

interface RazorpayCheckoutOptions {
  /** Publishable key id — from the server's payment hand-off. */
  key: string
  /** Paise — from the server's payment hand-off, never computed here. */
  amount: number
  currency: string
  name: string
  description?: string
  image?: string
  /** The server-created Razorpay order id — the amount is checked against
      it server-side by Razorpay, so a tampered amount cannot pay less. */
  order_id: string
  prefill?: { name?: string; email?: string; contact?: string }
  theme?: { color?: string }
  handler: (response: RazorpayPaymentSuccess) => void
  modal?: { ondismiss?: () => void }
}

interface RazorpayInstance {
  on(event: "payment.failed", handler: (response: { error: RazorpayPaymentError }) => void): void
  open(): void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance
  }
}

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js"

let scriptPromise: Promise<boolean> | null = null

/** Loads Razorpay Checkout once — resolves false when it can't (blocked,
    offline), so the caller can fall back to the studio-confirms flow. */
export function loadRazorpayCheckout(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true)
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve) => {
      const script = document.createElement("script")
      script.src = SCRIPT_SRC
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => {
        /* Allow a later attempt to re-add the script. */
        scriptPromise = null
        resolve(false)
      }
      document.body.appendChild(script)
    })
  }
  return scriptPromise
}
