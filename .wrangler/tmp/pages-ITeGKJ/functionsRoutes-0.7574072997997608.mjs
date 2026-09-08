import { onRequestPost as __api_webhooks_razorpay_ts_onRequestPost } from "C:\\thegentletwist\\thegentletwist\\functions\\api\\webhooks\\razorpay.ts"
import { onRequestPost as __api_checkout_ts_onRequestPost } from "C:\\thegentletwist\\thegentletwist\\functions\\api\\checkout.ts"

export const routes = [
    {
      routePath: "/api/webhooks/razorpay",
      mountPath: "/api/webhooks",
      method: "POST",
      middlewares: [],
      modules: [__api_webhooks_razorpay_ts_onRequestPost],
    },
  {
      routePath: "/api/checkout",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_checkout_ts_onRequestPost],
    },
  ]