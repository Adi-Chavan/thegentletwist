var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-DyKU0p/functionsWorker-0.18548710779504907.mjs
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
function readSheetsConfig(env) {
  const saEmail = env.GOOGLE_SA_EMAIL?.trim() ?? "";
  const saPrivateKey = env.GOOGLE_SA_PRIVATE_KEY?.trim() ?? "";
  const spreadsheetId = env.GOOGLE_SHEETS_ID?.trim() ?? "";
  const provided = [saEmail, saPrivateKey, spreadsheetId].filter((v) => v !== "").length;
  if (provided === 0) return null;
  if (provided < 3) throw new Error("google sheets config is incomplete");
  return { saEmail, saPrivateKey, spreadsheetId, tab: env.GOOGLE_SHEETS_TAB?.trim() || "Orders" };
}
__name(readSheetsConfig, "readSheetsConfig");
__name2(readSheetsConfig, "readSheetsConfig");
var PAYMENT_STATUSES = ["Draft", "Paid", "Failed", "Refunded"];
var ORDER_STATUSES = ["Placed", "Packed", "Shipped", "Delivered", "Cancelled"];
var PAYMENT_DRAFT = PAYMENT_STATUSES[0];
var PAYMENT_PAID = PAYMENT_STATUSES[1];
var PAYMENT_FAILED = PAYMENT_STATUSES[2];
var ORDER_PLACED = ORDER_STATUSES[0];
var ORDER_HEADERS = [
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
  "Attempt ID"
];
function orderRow(order, customer, payment, attemptId = "") {
  const address = [customer.address, customer.city, customer.state, customer.pincode].filter((part) => part.trim() !== "").join(", ");
  return [
    order.id,
    (/* @__PURE__ */ new Date()).toISOString(),
    customer.name,
    customer.phone,
    customer.email,
    address,
    order.items.map((l) => `${l.qty} \xD7 ${l.name} (${l.variantName})`).join("; "),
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
    attemptId
  ];
}
__name(orderRow, "orderRow");
__name2(orderRow, "orderRow");
var TOKEN_URL = "https://oauth2.googleapis.com/token";
var SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
var API = "https://sheets.googleapis.com/v4/spreadsheets";
var TIMEOUT_MS = 1e4;
var b64url = /* @__PURE__ */ __name2((data) => {
  let binary = "";
  for (const byte of data) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}, "b64url");
function privateKeyBytes(pem) {
  const body = pem.replace(/\\n/g, "\n").replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}
__name(privateKeyBytes, "privateKeyBytes");
__name2(privateKeyBytes, "privateKeyBytes");
async function accessToken(config) {
  const enc = new TextEncoder();
  const now = Math.floor(Date.now() / 1e3);
  const encode = /* @__PURE__ */ __name2((value) => b64url(enc.encode(JSON.stringify(value))), "encode");
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: config.saEmail,
    aud: TOKEN_URL,
    scope: SHEETS_SCOPE,
    iat: now,
    exp: now + 3600
  })}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    privateKeyBytes(config.saPrivateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned));
  const assertion = `${unsigned}.${b64url(new Uint8Array(signature))}`;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!res.ok) throw new Error(`google token endpoint responded ${res.status}`);
  const token = await res.json();
  if (typeof token.access_token !== "string") throw new Error("google token response missing access_token");
  return token.access_token;
}
__name(accessToken, "accessToken");
__name2(accessToken, "accessToken");
async function applyStatusDropdowns(token, config) {
  try {
    const meta = await fetch(`${API}/${config.spreadsheetId}?fields=sheets.properties`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!meta.ok) throw new Error(`google sheets metadata responded ${meta.status}`);
    const book = await meta.json();
    const sheet = book.sheets?.find((entry) => entry.properties?.title === config.tab);
    const sheetId = sheet?.properties?.sheetId;
    if (typeof sheetId !== "number") throw new Error("google sheets tab not found");
    const dropdown = /* @__PURE__ */ __name2((column, values) => ({
      setDataValidation: {
        range: { sheetId, startRowIndex: 1, startColumnIndex: column, endColumnIndex: column + 1 },
        rule: {
          condition: { type: "ONE_OF_LIST", values: values.map((value) => ({ userEnteredValue: value })) },
          showCustomUi: true,
          strict: true
        }
      }
    }), "dropdown");
    const res = await fetch(`${API}/${config.spreadsheetId}:batchUpdate`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        requests: [dropdown(15, PAYMENT_STATUSES), dropdown(16, ORDER_STATUSES)]
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!res.ok) throw new Error(`google sheets validation responded ${res.status}`);
  } catch (error) {
    console.error("[sheets] status dropdowns could not be applied \u2014 continuing:", error);
  }
}
__name(applyStatusDropdowns, "applyStatusDropdowns");
__name2(applyStatusDropdowns, "applyStatusDropdowns");
async function ensureHeaders(token, config) {
  const tab = encodeURIComponent(config.tab);
  const read = await fetch(`${API}/${config.spreadsheetId}/values/${tab}!1:1`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!read.ok) throw new Error(`google sheets read responded ${read.status}`);
  const sheet = await read.json();
  const first = Array.isArray(sheet.values) ? sheet.values[0] : void 0;
  if (Array.isArray(first) && first.some((cell) => typeof cell === "string" && cell.trim() !== "")) return;
  const write = await fetch(`${API}/${config.spreadsheetId}/values/${tab}!A1?valueInputOption=RAW`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ values: [ORDER_HEADERS] }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!write.ok) throw new Error(`google sheets header write responded ${write.status}`);
  await applyStatusDropdowns(token, config);
}
__name(ensureHeaders, "ensureHeaders");
__name2(ensureHeaders, "ensureHeaders");
async function appendRow(token, config, row) {
  const res = await fetch(
    `${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ values: [row] }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    }
  );
  if (!res.ok) throw new Error(`google sheets append responded ${res.status}`);
  const done = await res.json();
  const updated = done.updates?.updatedRows;
  if (typeof updated !== "number" || updated < 1) throw new Error("google sheets append reported no rows");
}
__name(appendRow, "appendRow");
__name2(appendRow, "appendRow");
async function writeOrderRow(config, row) {
  const token = await accessToken(config);
  await ensureHeaders(token, config);
  await appendRow(token, config, row);
}
__name(writeOrderRow, "writeOrderRow");
__name2(writeOrderRow, "writeOrderRow");
async function findPaymentRow(token, config, razorpayOrderId) {
  const read = await fetch(`${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!N1:P`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!read.ok) throw new Error(`google sheets read responded ${read.status}`);
  const sheet = await read.json();
  const rows = Array.isArray(sheet.values) ? sheet.values : [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row)) continue;
    if (String(row[0] ?? "") !== razorpayOrderId) continue;
    return { rowNumber: i + 1, paymentStatus: String(row[2] ?? "") };
  }
  return null;
}
__name(findPaymentRow, "findPaymentRow");
__name2(findPaymentRow, "findPaymentRow");
async function writeStatusCells(token, config, rowNumber, razorpayPaymentId, paymentStatus) {
  const write = await fetch(
    `${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!O${rowNumber}:P${rowNumber}?valueInputOption=RAW`,
    {
      method: "PUT",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ values: [[razorpayPaymentId, paymentStatus]] }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    }
  );
  if (!write.ok) throw new Error(`google sheets update responded ${write.status}`);
}
__name(writeStatusCells, "writeStatusCells");
__name2(writeStatusCells, "writeStatusCells");
async function markOrderPaid(config, razorpayOrderId, razorpayPaymentId) {
  const token = await accessToken(config);
  const found = await findPaymentRow(token, config, razorpayOrderId);
  if (found === null) return "missing";
  if (found.paymentStatus === PAYMENT_PAID) return "already-paid";
  await writeStatusCells(token, config, found.rowNumber, razorpayPaymentId, PAYMENT_PAID);
  return "updated";
}
__name(markOrderPaid, "markOrderPaid");
__name2(markOrderPaid, "markOrderPaid");
async function markPaymentFailed(config, razorpayOrderId) {
  const token = await accessToken(config);
  const found = await findPaymentRow(token, config, razorpayOrderId);
  if (found === null) return "missing";
  if (found.paymentStatus !== PAYMENT_DRAFT) return "skipped";
  await writeStatusCells(token, config, found.rowNumber, "", PAYMENT_FAILED);
  return "failed";
}
__name(markPaymentFailed, "markPaymentFailed");
__name2(markPaymentFailed, "markPaymentFailed");
async function findAttempt(config, attemptId) {
  const token = await accessToken(config);
  const read = await fetch(`${API}/${config.spreadsheetId}/values/${encodeURIComponent(config.tab)}!A1:S`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!read.ok) throw new Error(`google sheets read responded ${read.status}`);
  const sheet = await read.json();
  const rows = Array.isArray(sheet.values) ? sheet.values : [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row)) continue;
    if (String(row[18] ?? "") !== attemptId) continue;
    return {
      orderId: String(row[0] ?? ""),
      total: Number(row[12] ?? 0),
      razorpayOrderId: String(row[13] ?? ""),
      razorpayPaymentId: String(row[14] ?? ""),
      paymentStatus: String(row[15] ?? "")
    };
  }
  return null;
}
__name(findAttempt, "findAttempt");
__name2(findAttempt, "findAttempt");
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff" }
  });
}
__name(json, "json");
__name2(json, "json");
var fail = /* @__PURE__ */ __name2((message, status = 400) => json({ error: message }, status), "fail");
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord, "isRecord");
__name2(isRecord, "isRecord");
async function webhookSignature(body, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, body);
  return [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(webhookSignature, "webhookSignature");
__name2(webhookSignature, "webhookSignature");
function signaturesMatch(provided, expected) {
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
__name(signaturesMatch, "signaturesMatch");
__name2(signaturesMatch, "signaturesMatch");
function paymentEntity(payload) {
  const wrapper = isRecord(payload.payload) ? payload.payload.payment : void 0;
  const entity = isRecord(wrapper) ? wrapper.entity : void 0;
  const paymentId = isRecord(entity) ? entity.id : void 0;
  const razorpayOrderId = isRecord(entity) ? entity.order_id : void 0;
  if (typeof paymentId !== "string" || typeof razorpayOrderId !== "string") return null;
  return { paymentId, razorpayOrderId };
}
__name(paymentEntity, "paymentEntity");
__name2(paymentEntity, "paymentEntity");
async function onRequestPost({ request, env }) {
  const secret = env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret) {
    console.error("[webhook] RAZORPAY_WEBHOOK_SECRET is not configured \u2014 rejecting");
    return fail("Webhook is not configured.", 503);
  }
  const raw = new Uint8Array(await request.arrayBuffer());
  const provided = request.headers.get("x-razorpay-signature") ?? "";
  const expected = await webhookSignature(raw, secret);
  if (!provided || !signaturesMatch(provided, expected)) {
    console.error("[webhook] razorpay signature mismatch \u2014 rejected, sheet untouched");
    return fail("Invalid signature.", 400);
  }
  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    console.error("[webhook] razorpay body was not JSON");
    return fail("Malformed payload.", 400);
  }
  if (!isRecord(payload)) return fail("Malformed payload.", 400);
  const eventId = typeof payload.id === "string" ? payload.id : "unknown";
  if (payload.event !== "payment.captured" && payload.event !== "payment.failed") {
    console.log(`[webhook] ignored event ${payload.event ?? "(none)"} (${eventId})`);
    return json({ ok: true });
  }
  const payment = paymentEntity(payload);
  if (payment === null) {
    console.error(`[webhook] ${String(payload.event)} payload was malformed (${eventId})`);
    return fail("Malformed payload.", 400);
  }
  let sheetsConfig;
  try {
    sheetsConfig = readSheetsConfig(env);
  } catch {
    console.error(`[webhook] google sheets config is incomplete (${eventId})`);
    return fail("Order ledger is misconfigured.", 503);
  }
  if (!sheetsConfig) {
    console.error(`[webhook] order ledger is unconfigured \u2014 cannot confirm payment (${eventId})`);
    return fail("Order ledger is not configured.", 503);
  }
  try {
    const result = payload.event === "payment.captured" ? await markOrderPaid(sheetsConfig, payment.razorpayOrderId, payment.paymentId) : await markPaymentFailed(sheetsConfig, payment.razorpayOrderId);
    if (result === "missing") {
      console.error(
        `[webhook] no ledger row carries razorpay order ${payment.razorpayOrderId} (${eventId})`
      );
    } else {
      console.log(
        `[webhook] ${String(payload.event)} for ${payment.razorpayOrderId}: ${result} (${eventId})`
      );
    }
    return json({ ok: true, result });
  } catch {
    console.error(`[webhook] ledger update failed \u2014 responding 502 for retry (${eventId})`);
    return fail("The order ledger didn't respond \u2014 please retry.", 502);
  }
}
__name(onRequestPost, "onRequestPost");
__name2(onRequestPost, "onRequestPost");
var CATALOGUE = [
  {
    id: "p01",
    slug: "single-sunflower-bouquet",
    name: "Single Sunflower Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 300,
    stock: 12,
    active: true,
    variants: [{ id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441" }]
  },
  {
    id: "p02",
    slug: "double-sunflower-bouquet",
    name: "Double Sunflower Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 549,
    stock: 9,
    active: true,
    variants: [{ id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441" }]
  },
  {
    id: "p03",
    slug: "rose-bouquet",
    name: "Rose Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 249,
    stock: 10,
    active: true,
    variants: [{ id: "deep-crimson", name: "Deep Crimson", hex: "#a63d40" }]
  },
  {
    id: "p04",
    slug: "lily-bouquet",
    name: "Lily Bouquet",
    category: "bouquets",
    collection: "bouquet-collection",
    price: 349,
    stock: 8,
    active: true,
    variants: [{ id: "cloud-ivory", name: "Cloud Ivory", hex: "#f2ead9" }]
  },
  {
    id: "p05",
    slug: "hand-tied-tulip-bundle",
    name: "Hand-Tied Tulip Bundle",
    category: "bouquets",
    collection: "bloom-collection",
    price: 80,
    stock: 14,
    active: true,
    variants: [
      { id: "powder-blue", name: "Powder Blue", hex: "#a9c0d6" },
      { id: "lilac", name: "Lilac", hex: "#b7a6d6" },
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f" },
      { id: "butter-yellow", name: "Butter Yellow", hex: "#e9d18a" },
      { id: "cloud-ivory", name: "Cloud Ivory", hex: "#f2ead9" }
    ]
  },
  {
    id: "p06",
    slug: "hibiscus-trio",
    name: "Hibiscus Trio",
    category: "stems",
    collection: "bloom-collection",
    price: 80,
    stock: 16,
    active: true,
    variants: [{ id: "deep-crimson", name: "Deep Crimson", hex: "#a63d40" }]
  },
  {
    id: "p07",
    slug: "mixed-lily-stems",
    name: "Mixed Lily Stems",
    category: "stems",
    collection: "bloom-collection",
    price: 120,
    stock: 12,
    active: true,
    variants: [
      { id: "powder-blue", name: "Powder Blue", hex: "#a9c0d6" },
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f" },
      { id: "deep-maroon", name: "Deep Maroon", hex: "#7c2d3a" },
      { id: "cloud-ivory", name: "Cloud Ivory", hex: "#f2ead9" }
    ]
  },
  {
    id: "p08",
    slug: "potted-bloom-no-1",
    name: "Potted Bloom No. I",
    category: "pots",
    collection: "potted",
    price: 200,
    stock: 11,
    active: true,
    variants: [
      { id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441" },
      { id: "powder-blue", name: "Powder Blue", hex: "#a9c0d6" }
    ]
  },
  {
    id: "p09",
    slug: "potted-bloom-no-2",
    name: "Potted Bloom No. II",
    category: "pots",
    collection: "potted",
    price: 229,
    stock: 9,
    active: true,
    variants: [
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f" },
      { id: "butter-yellow", name: "Butter Yellow", hex: "#e9d18a" }
    ]
  },
  {
    id: "p10",
    slug: "the-bloom-bun",
    name: "The Bloom Bun",
    category: "hair",
    collection: "wearable",
    price: 100,
    stock: 15,
    active: true,
    variants: [
      { id: "rose-blush", name: "Rose Blush", hex: "#d98a8f", stock: 5 },
      { id: "powder-blue", name: "Powder Blue", hex: "#4a6da7", stock: 4 },
      { id: "sunflower-gold", name: "Sunflower Gold", hex: "#d9a441", stock: 6 }
    ]
  },
  {
    id: "p11",
    slug: "the-custom-bouquet",
    name: "The Custom Bouquet",
    category: "custom",
    collection: "custom",
    price: 499,
    stock: 5,
    active: true,
    variants: [{ id: "made-to-your-theme", name: "Made to your theme", hex: "#57534a" }]
  }
];
var FREE_SHIPPING_THRESHOLD = 2500;
var STANDARD_SHIPPING = 99;
var EXPRESS_SHIPPING = 199;
var PROMO_CODES = {
  GENTLE10: 0.1
};
function shippingFor(subtotal, delivery) {
  if (delivery === "express") return EXPRESS_SHIPPING;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
}
__name(shippingFor, "shippingFor");
__name2(shippingFor, "shippingFor");
function discountFor(subtotal, promo) {
  if (!promo) return 0;
  const rate = PROMO_CODES[promo.toUpperCase()];
  return rate ? Math.round(subtotal * rate) : 0;
}
__name(discountFor, "discountFor");
__name2(discountFor, "discountFor");
function findCatalogueProduct(productId) {
  return CATALOGUE.find((p) => p.id === productId);
}
__name(findCatalogueProduct, "findCatalogueProduct");
__name2(findCatalogueProduct, "findCatalogueProduct");
function unitPrice(product, variantId) {
  const variant = product.variants.find((v) => v.id === variantId);
  return variant ? variant.price ?? product.price : void 0;
}
__name(unitPrice, "unitPrice");
__name2(unitPrice, "unitPrice");
function variantStock(product, variantId) {
  const variant = product.variants.find((v) => v.id === variantId);
  return variant ? variant.stock ?? product.stock : void 0;
}
__name(variantStock, "variantStock");
__name2(variantStock, "variantStock");
var CHECKOUT_FIELDS = ["name", "email", "phone", "address", "city", "state", "pincode"];
var FIELD_TOO_LONG = "That's a little long for this field \u2014 please shorten it and try again.";
var CHECKOUT_FIELD_RULES = {
  name: { required: "Please tell us your name.", max: 80 },
  email: {
    required: "Please add your email so we can send your receipt.",
    max: 254,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    invalid: "That email doesn't look quite right \u2014 please check it."
  },
  phone: {
    required: "Please add a phone number so the courier can reach you.",
    pattern: /^[\d\s()+-]{10,15}$/,
    invalid: "That phone number doesn't look right \u2014 digits and spaces, please."
  },
  address: { required: "Please add the address where we should deliver.", max: 300 },
  city: { required: "Please tell us your city.", max: 80 },
  state: { required: "Please choose your state.", max: 80 },
  pincode: {
    required: "Please add your 6-digit PIN.",
    pattern: /^\d{6}$/,
    invalid: "A PIN code is exactly 6 digits \u2014 please check it."
  }
};
function validateCheckoutField(key, value) {
  const rule = CHECKOUT_FIELD_RULES[key];
  const trimmed = value.trim();
  if (trimmed === "") return rule.required;
  if (rule.max !== void 0 && trimmed.length > rule.max) return FIELD_TOO_LONG;
  if (rule.pattern && !rule.pattern.test(trimmed)) return rule.invalid ?? "Please check this field and try again.";
  return null;
}
__name(validateCheckoutField, "validateCheckoutField");
__name2(validateCheckoutField, "validateCheckoutField");
function validateCheckoutCustomer(record) {
  for (const key of CHECKOUT_FIELDS) {
    const value = record[key];
    if (typeof value !== "string") return CHECKOUT_FIELD_RULES[key].required;
    const problem = validateCheckoutField(key, value);
    if (problem) return problem;
  }
  return null;
}
__name(validateCheckoutCustomer, "validateCheckoutCustomer");
__name2(validateCheckoutCustomer, "validateCheckoutCustomer");
function readCheckoutCustomer(record) {
  const field = /* @__PURE__ */ __name2((key) => {
    const value = record[key];
    return typeof value === "string" ? value : "";
  }, "field");
  return {
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    address: field("address"),
    city: field("city"),
    state: field("state"),
    pincode: field("pincode")
  };
}
__name(readCheckoutCustomer, "readCheckoutCustomer");
__name2(readCheckoutCustomer, "readCheckoutCustomer");
var MAX_LINES = 30;
var MAX_QTY = 20;
var ID_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
async function internalOrderId(seed, paymentOrderId) {
  const source = paymentOrderId ?? seed;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source)));
  let body = "";
  for (let i = 0; i < 8; i++) {
    body += ID_ALPHABET[digest[i] % 32];
  }
  return `TGT-${(/* @__PURE__ */ new Date()).getFullYear()}-${body}`;
}
__name(internalOrderId, "internalOrderId");
__name2(internalOrderId, "internalOrderId");
function json2(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff" }
  });
}
__name(json2, "json2");
__name2(json2, "json");
var fail2 = /* @__PURE__ */ __name2((message, status = 400) => json2({ error: message }, status), "fail");
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord2, "isRecord2");
__name2(isRecord2, "isRecord");
var WINDOW_MS = 15 * 6e4;
var WINDOW_MAX = 10;
var MAX_BODY_BYTES = 64 * 1024;
var recentOrders = /* @__PURE__ */ new Map();
function rateLimited(ip) {
  const now = Date.now();
  const hits = (recentOrders.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (hits.length >= WINDOW_MAX) {
    recentOrders.set(ip, hits);
    return true;
  }
  hits.push(now);
  recentOrders.set(ip, hits);
  if (recentOrders.size > 1e4) {
    const oldest = recentOrders.keys().next().value;
    if (oldest !== void 0) recentOrders.delete(oldest);
  }
  return false;
}
__name(rateLimited, "rateLimited");
__name2(rateLimited, "rateLimited");
function originAllowed(request, env) {
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  if (originHost === (request.headers.get("host") ?? "")) return true;
  return (env.ALLOWED_ORIGINS ?? "").split(",").map((host) => host.trim()).filter((host) => host !== "").includes(originHost);
}
__name(originAllowed, "originAllowed");
__name2(originAllowed, "originAllowed");
async function onRequestPost2({ request, env }) {
  if (!originAllowed(request, env)) {
    return fail2("This request didn't come from the studio's site.", 403);
  }
  if (rateLimited(request.headers.get("cf-connecting-ip") ?? "unknown")) {
    console.error("[checkout] rate limit hit \u2014 responding 429");
    return fail2("That's a lot of orders in a short time \u2014 please wait a few minutes and try again.", 429);
  }
  const declared = request.headers.get("content-length");
  if (declared !== null && Number(declared) > MAX_BODY_BYTES) {
    return fail2("We couldn't read that request \u2014 please try again.", 413);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return fail2("We couldn't read that request \u2014 please try again.");
  }
  if (!isRecord2(body)) return fail2("We couldn't read that request \u2014 please try again.");
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return fail2("Your cart came through empty \u2014 add a piece and try again.");
  }
  if (body.items.length > MAX_LINES) {
    return fail2("That's more pieces than one order can hold \u2014 please split it, or write to us.");
  }
  const seen = /* @__PURE__ */ new Set();
  const lines = [];
  for (const raw of body.items) {
    if (!isRecord2(raw)) {
      return fail2("We couldn't read an item in your cart \u2014 please refresh and try again.");
    }
    const { productId, variantId, qty } = raw;
    if (typeof productId !== "string" || typeof variantId !== "string") {
      return fail2("We couldn't read an item in your cart \u2014 please refresh and try again.");
    }
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return fail2("Quantities must be between 1 and 20 per piece.");
    }
    const key = `${productId}::${variantId}`;
    if (seen.has(key)) {
      return fail2("Your cart has a repeated piece \u2014 please review it and try again.");
    }
    seen.add(key);
    const product = findCatalogueProduct(productId);
    const variant = product?.variants.find((v) => v.id === variantId);
    if (!product || !product.active || !variant) {
      return fail2("One of these pieces is no longer offered \u2014 please review your cart.");
    }
    const stock = variantStock(product, variantId);
    if (stock === void 0 || qty > stock) {
      return fail2(
        `Only ${stock ?? 0} of ${product.name} remain in stock \u2014 please adjust your cart.`,
        409
      );
    }
    const price = unitPrice(product, variantId);
    if (price === void 0) {
      return fail2("One of these pieces is no longer offered \u2014 please review your cart.");
    }
    lines.push({
      productId,
      variantId,
      slug: product.slug,
      name: product.name,
      variantName: variant.name,
      unitPrice: price,
      qty,
      lineTotal: price * qty
    });
  }
  if (!isRecord2(body.customer)) return fail2("Please fill in every delivery field.");
  const customerProblem = validateCheckoutCustomer(body.customer);
  if (customerProblem) return fail2(customerProblem);
  const customer = readCheckoutCustomer(body.customer);
  const delivery = body.delivery;
  if (delivery !== "standard" && delivery !== "express") {
    return fail2("Choose standard or express delivery.");
  }
  const paymentMethod = body.payment;
  if (paymentMethod !== "upi" && paymentMethod !== "card") {
    return fail2("Choose UPI or card.");
  }
  let promo;
  if (body.promo !== void 0) {
    if (typeof body.promo !== "string" || body.promo.trim() === "") {
      return fail2("That promo code isn't one of ours \u2014 please remove it and try again.");
    }
    promo = body.promo.trim().toUpperCase();
    if (PROMO_CODES[promo] === void 0) {
      return fail2("That promo code isn't one of ours \u2014 please remove it and try again.");
    }
  }
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const shipping = shippingFor(subtotal, delivery);
  const discount = discountFor(subtotal, promo);
  const total = Math.max(0, subtotal + shipping - discount);
  if (total < 1) {
    return fail2("The order total came out empty \u2014 please review your cart and try again.");
  }
  const attemptId = typeof body.attemptId === "string" && body.attemptId !== "" && body.attemptId.length <= 64 ? body.attemptId : "";
  let sheetsConfig;
  try {
    sheetsConfig = readSheetsConfig(env);
  } catch {
    console.error("[checkout] google sheets config is incomplete \u2014 responding 502");
    return fail2("The studio couldn't record this order \u2014 please try again in a moment.", 502);
  }
  if (sheetsConfig !== null && attemptId !== "") {
    try {
      const replay = await findAttempt(sheetsConfig, attemptId);
      if (replay !== null) {
        console.error(`[checkout] repeated attempt \u2014 replaying ${replay.orderId}`);
        const publishableKeyId = env.RAZORPAY_KEY_ID;
        return json2(
          {
            error: "This cart was already ordered \u2014 it's with the studio.",
            duplicate: true,
            orderId: replay.orderId,
            paid: replay.paymentStatus === PAYMENT_PAID,
            paymentId: replay.razorpayPaymentId,
            payment: replay.paymentStatus !== PAYMENT_PAID && replay.razorpayOrderId !== "" && publishableKeyId ? {
              provider: "razorpay",
              orderId: replay.razorpayOrderId,
              keyId: publishableKeyId,
              amount: replay.total * 100,
              currency: "INR"
            } : null
          },
          409
        );
      }
    } catch {
      console.error("[checkout] ledger dedupe read failed \u2014 responding 502");
      return fail2("The studio couldn't record this order \u2014 please try again in a moment.", 502);
    }
  }
  const seed = crypto.randomUUID();
  let razorpay = null;
  const keyId = env.RAZORPAY_KEY_ID;
  const keySecret = env.RAZORPAY_KEY_SECRET;
  if (keyId && keySecret) {
    try {
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`
        },
        /* A hung gateway must not hang the order — 10s and out. */
        signal: AbortSignal.timeout(1e4),
        body: JSON.stringify({
          /* Paise — derived above from catalogue prices and quantities. */
          amount: total * 100,
          currency: "INR",
          receipt: seed,
          notes: { order_id: seed }
        })
      });
      if (!res.ok) {
        console.error(`[checkout] razorpay rejected the order (status ${res.status})`);
        throw new Error("razorpay rejected the order");
      }
      const created = await res.json();
      if (typeof created.id !== "string") {
        console.error("[checkout] razorpay response was missing the order id");
        throw new Error("razorpay order id missing");
      }
      razorpay = {
        provider: "razorpay",
        orderId: created.id,
        keyId,
        amount: total * 100,
        currency: "INR"
      };
    } catch {
      console.error("[checkout] razorpay order creation failed \u2014 responding 502");
      return fail2("The payment gateway didn't respond \u2014 please try again in a moment.", 502);
    }
  }
  const orderId = await internalOrderId(seed, razorpay?.orderId);
  const order = {
    id: orderId,
    currency: "INR",
    items: lines,
    subtotal,
    shipping,
    discount,
    total,
    delivery,
    ...promo ? { promoApplied: promo } : {}
  };
  if (sheetsConfig) {
    try {
      await writeOrderRow(sheetsConfig, orderRow(order, customer, razorpay, attemptId));
    } catch {
      console.error("[checkout] google sheets write failed \u2014 responding 502");
      return fail2("The studio couldn't record this order \u2014 please try again in a moment.", 502);
    }
  }
  const response = { order, payment: razorpay };
  return json2(response);
}
__name(onRequestPost2, "onRequestPost2");
__name2(onRequestPost2, "onRequestPost");
var routes = [
  {
    routePath: "/api/webhooks/razorpay",
    mountPath: "/api/webhooks",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/checkout",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult) {
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: mountMatchResult.path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// ../../Users/adich/AppData/Local/npm-cache/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// ../../Users/adich/AppData/Local/npm-cache/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-H9Ly0E/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// ../../Users/adich/AppData/Local/npm-cache/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-H9Ly0E/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=functionsWorker-0.18548710779504907.js.map
