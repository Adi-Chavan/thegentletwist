# Deployment & Setup Guide

Step-by-step setup for production on Cloudflare Pages. Nothing here contains
real credentials — every secret lives only in the Cloudflare dashboard (or a
git-ignored `.dev.vars` for local testing).

```
Browser ──POST /api/checkout──▶ Cloudflare Function ──▶ Razorpay Orders API
                                        │
                                        └──▶ Google Sheet (private ledger)
Razorpay ──POST /api/webhooks/razorpay──▶ Cloudflare Function ──▶ Sheet (Draft→Paid)
```

Two endpoints exist, both POST-only, auto-routed by file path:

| Endpoint | File | Purpose |
|---|---|---|
| `POST /api/checkout` | `functions/api/checkout.ts` | Validates/prices the order, creates the Razorpay order, writes one ledger row (`Payment Status = Draft`, `Order Status = Placed`) |
| `POST /api/webhooks/razorpay` | `functions/api/webhooks/razorpay.ts` | Signature-verified payment confirmation — the **only** thing that marks an order `Paid` |

---

## 1. Deploy to Cloudflare Pages

1. Push this repository to GitHub/GitLab.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git** → select the repo.
3. Build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - Leave *"Include dev dependencies"* on (default) — the build regenerates
     image derivatives using `sharp` (a devDependency).
4. **Save and Deploy.** You get a temporary `*.pages.dev` URL. Set the
   environment variables (step 2) before real testing.

## 2. Custom domain

1. Pages project → **Custom domains → Set up a custom domain** → add
   `thegentletwist.com` (and `www.` if used); follow the DNS instructions.
2. Cross-origin setup is **not needed**: the storefront and both API
   functions are served from the same domain, so same-origin posts pass
   automatically and no CORS headers exist.
3. Optional — `ALLOWED_ORIGINS`: only set it if checkout must also be posted
   from a *different* host (comma-separated, e.g.
   `thegentletwist.com,www.thegentletwist.com`).

## 3. Environment variables & secrets

Pages project → **Settings → Environment variables**. Add to **Production**
*and* **Preview**. Never commit real values — they live only here (and in a
git-ignored `.dev.vars` for local `wrangler pages dev` testing; see
`.dev.vars.example` for the same list).

| Variable | Value / where it comes from | Secret? |
|---|---|---|
| `RAZORPAY_KEY_ID` | Razorpay Dashboard → Settings → API Keys → **Key Id** (`rzp_test_…` or `rzp_live_…`) | No (publishable) |
| `RAZORPAY_KEY_SECRET` | Same page → generate keys → **Key Secret** | **Yes** |
| `RAZORPAY_WEBHOOK_SECRET` | The secret *you* type when creating the webhook (step 4) — must match exactly | **Yes** |
| `GOOGLE_SA_EMAIL` | Service-account JSON → `client_email` | Sensitive |
| `GOOGLE_SA_PRIVATE_KEY` | Service-account JSON → `private_key` (multiline or `\n`-escaped both work) | **Yes** |
| `GOOGLE_SHEETS_ID` | The long id in the ledger sheet's URL (`…/d/<ID>/edit`) | Sensitive |
| `GOOGLE_SHEETS_TAB` | Tab name — default `Orders` (optional) | No |
| `ALLOWED_ORIGINS` | Optional — see step 2 | No |

Notes:

- **Test/live separation:** use `rzp_test_…` keys on **Preview**, `rzp_live_…`
  keys on **Production** (live requires completed Razorpay KYC). Never mix a
  test key id with a live secret.
- **Ledger off mode:** leave all four `GOOGLE_*` empty and orders still work
  (no sheet, no webhook confirmation) — useful while the sheet is being set
  up. Setting only *some* of the first three fails orders loudly, by design.
- If a secret ever leaks, rotate it in Razorpay/Google and update the Pages
  env — no redeploy needed beyond re-running the build.

## 4. Razorpay webhook

1. Razorpay Dashboard → **Settings → Webhooks → Add New Webhook**.
2. **URL:** `https://<your-production-domain>/api/webhooks/razorpay`
3. **Secret:** generate a long random string — put the *same* value in the
   `RAZORPAY_WEBHOOK_SECRET` Pages env. The endpoint verifies every delivery
   against it (HMAC-SHA256) and fails closed without it.
4. **Active events:** tick exactly
   - `payment.captured` — marks the sheet row `Paid` and records the payment id
   - `payment.failed` — marks a still-`Draft` row `Failed`
5. Save, then use Razorpay's **Send test webhook** and confirm a 200 in the
   webhook log.

## 5. Google Sheets (the private order ledger)

1. Create a spreadsheet; add a tab named `Orders` (or set `GOOGLE_SHEETS_TAB`).
2. Copy its **Sheet ID** from the URL into `GOOGLE_SHEETS_ID`.
3. Google Cloud Console:
   - Enable the **Google Sheets API**.
   - **IAM → Service Accounts → Create** (no special roles needed) →
     **Keys → Add key → JSON** → download.
   - From the JSON: `client_email` → `GOOGLE_SA_EMAIL`, `private_key` →
     `GOOGLE_SA_PRIVATE_KEY`.
4. **Share the spreadsheet** with the service account's email as **Editor** —
   exactly one grantee. Never share it "Anyone with the link": customer names,
   phones, emails and addresses live only in this private sheet and the
   Razorpay dashboard.
5. The ledger initialises itself on the first order: header row + dropdown
   validation on **Payment Status** (`Draft / Paid / Failed / Refunded`) and
   **Order Status** (`Placed / Packed / Shipped / Delivered / Cancelled`).
   The studio manages Order Status and Tracking Number by hand in the sheet;
   the system never rewrites them.

## 6. Go-live checklist

1. **Test mode first** (`rzp_test_…` on Preview): place an order → a sheet row
   appears (`Draft` / `Placed`) → pay with Razorpay's test card → the webhook
   flips the row to `Paid` with the payment id.
2. Close the payment window mid-flow → the row stays `Draft`; the sheet's
   `Order Status` stays `Placed` — the studio follows up.
3. Refresh the confirmation page → the same confirmation, no duplicate order.
4. Razorpay dashboard → webhook log shows 200s (no 400/502).
5. Switch **Production** env to `rzp_live_…` keys (webhook secret can stay the
   same; re-create the webhook in the live dashboard with the same URL +
   secret) → verify one small live order end-to-end.

## 7. Local development

```sh
npm install
cp .dev.vars.example .dev.vars   # fill in test values — never commit this file
npm run dev                      # storefront only (functions off)
npx wrangler pages dev           # storefront + both functions, reads .dev.vars
```
