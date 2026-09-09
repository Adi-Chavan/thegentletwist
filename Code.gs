/**
 * The Gentle Twist — order ledger (Google Apps Script Web App).
 *
 * Bound to the private "Orders" spreadsheet in the studio's Drive. The
 * deployed Web App runs as the spreadsheet's owner ("Execute as: Me"), so
 * the sheet is shared with nobody — not even a service account. The Pages
 * functions talk only to this Web App's /exec endpoint.
 *
 * Contract: every request is a POST whose JSON body carries
 *   { secret, action, ...fields }
 * The secret must equal this script's SECRET Script Property (Project
 * Settings → Script Properties → add `SECRET`). Actions:
 *   append      { row }                                      → null
 *   findAttempt { attemptId }                                → replay | null
 *   markPaid    { razorpayOrderId, razorpayPaymentId }       → updated | already-paid | missing
 *   markFailed  { razorpayOrderId }                          → failed | skipped | missing
 * Answers JSON: { ok: true, result } or { ok: false, error }.
 *
 * The sheet initialises itself on the first append: header row + the two
 * status dropdowns (Payment Status column P, Order Status column Q). The
 * studio manages Order Status (Q) and Tracking Number (R) by hand in the
 * sheet; the script never rewrites them.
 *
 * Deploy: Deploy → New deployment → Web app → Execute as: Me → Who has
 * access: Anyone. Copy the /exec URL into GOOGLE_SCRIPT_URL.
 */

const SHEET_NAME = 'Orders'

const HEADERS = [
  'Order ID',
  'Timestamp',
  'Customer',
  'Phone',
  'Email',
  'Delivery Address',
  'Product Details',
  'Quantity',
  'Subtotal',
  'Shipping',
  'Discount',
  'Promo',
  'Total',
  'Razorpay Order ID',
  'Razorpay Payment ID',
  'Payment Status',
  'Order Status',
  'Tracking Number',
  'Attempt ID'
]

const PAYMENT_STATUSES = ['Draft', 'Paid', 'Failed', 'Refunded']
const ORDER_STATUSES = ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled']

/* Column indexes (1-based): A..S per HEADERS above. */
const COL = {
  ORDER_ID: 1,
  CUSTOMER: 3,
  PHONE: 4,
  EMAIL: 5,
  DELIVERY_ADDRESS: 6,
  PROMO: 12,
  TOTAL: 13,
  RZP_ORDER_ID: 14,
  RZP_PAYMENT_ID: 15,
  PAYMENT_STATUS: 16,
  ORDER_STATUS: 17,
  ATTEMPT_ID: 19
}

/** Simple health check — confirms the Web App is deployed and reachable
    without revealing anything about the sheet or the secret. */
function doGet() {
  return json({ ok: true, service: 'order ledger' })
}

function doPost(e) {
  return handle(e)
}

function handle(e) {
  try {
    const secret = getSecret()
    if (!secret) return json({ ok: false, error: 'script secret is not configured' })
    const body = parseBody(e)
    if (!body || body.secret !== secret) return json({ ok: false, error: 'invalid secret' })
    var result
    switch (body.action) {
      case 'append': result = appendAction(body); break
      case 'findAttempt': result = findAttemptAction(body); break
      case 'markPaid': result = markPaidAction(body); break
      case 'markFailed': result = markFailedAction(body); break
      default: return json({ ok: false, error: 'unknown action' })
    }
    return json({ ok: true, result: result === undefined ? null : result })
  } catch (error) {
    console.error('ledger: ' + String(error))
    return json({ ok: false, error: 'internal error' })
  }
}

/* ---- Helpers ---- */

/** The shared secret — set it once as a Script Property (Project Settings
    → Script Properties → add `SECRET` = the same value as the Pages env
    GOOGLE_SCRIPT_SECRET). Kept out of this file's source. */
function getSecret() {
  return PropertiesService.getScriptProperties().getProperty('SECRET')
}

function parseBody(e) {
  const raw = e && e.postData && e.postData.contents
  if (!raw) return null
  return JSON.parse(raw)
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON)
}

function getSheet() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME)
  if (!sheet) throw new Error('sheet "' + SHEET_NAME + '" not found')
  return sheet
}

/** One-time init: the header row when the sheet's first row is empty, plus
    the two status dropdowns. The studio's manual editing stays inside the
    agreed vocabularies; the dropdowns are editing comfort, applied only
    alongside the header row. */
function ensureInit(sheet) {
  if (sheet.getLastRow() > 0) {
    const first = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0]
    var occupied = false
    for (var i = 0; i < first.length; i++) {
      if (String(first[i] || '').trim() !== '') { occupied = true; break }
    }
    if (occupied) return
  }
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
  applyDropdowns(sheet)
}

/** The two status dropdowns — Payment Status (column P) and Order Status
    (column Q), rows 2 down, strict, with the dropdown UI. */
function applyDropdowns(sheet) {
  var dropdown = function (column, values) {
    var rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(values, true)
      .setAllowInvalid(false)
      .build()
    sheet.getRange(2, column, sheet.getMaxRows() - 1, 1).setDataValidation(rule)
  }
  dropdown(COL.PAYMENT_STATUS, PAYMENT_STATUSES)
  dropdown(COL.ORDER_STATUS, ORDER_STATUSES)
}

/** Reads one action's body fields — everything but the secret, with every
    value normalised to a trimmed string. */
function fields(body) {
  var out = {}
  for (var key in body) {
    if (key === 'secret') continue
    out[key] = String(body[key] === undefined || body[key] === null ? '' : body[key]).trim()
  }
  return out
}

/* ---- Actions ---- */

/** Spreadsheet formula-injection guard — Apps Script parses strings that
    begin with = + - @ as spreadsheet formulas. The customer-controlled and
    browser-controlled text cells are force-stored as literal text with a
    leading apostrophe; Sheets strips the marker and displays the value
    verbatim, so normal values pass through unchanged. Server-derived
    numeric cells (quantity, amounts) and the server-generated order id are
    not touched. */
var LITERAL_TEXT_COLUMNS = [
  COL.CUSTOMER,
  COL.PHONE,
  COL.EMAIL,
  COL.DELIVERY_ADDRESS,
  COL.PROMO,
  COL.ATTEMPT_ID
]

function asLiteralText(value) {
  var text = String(value === undefined || value === null ? '' : value)
  return /^[=+-@]/.test(text) ? "'" + text : text
}

/** Appends one 19-column order row — creating the header row and the two
    status dropdowns on first use. Validates the row's shape server-side
    (exactly HEADERS.length cells, with an order id and an attempt id)
    before touching the sheet. */
function appendAction(body) {
  var row = body.row
  if (!Array.isArray(row) || row.length !== HEADERS.length) {
    throw new Error('append requires a row of exactly ' + HEADERS.length + ' cells')
  }
  if (String(row[COL.ORDER_ID - 1] || '').trim() === '') {
    throw new Error('append requires an order id')
  }
  if (String(row[COL.ATTEMPT_ID - 1] || '').trim() === '') {
    throw new Error('append requires an attempt id')
  }
  /* Force the controlled text cells to literal text before the write. */
  var stored = row.slice()
  LITERAL_TEXT_COLUMNS.forEach(function (column) {
    stored[column - 1] = asLiteralText(stored[column - 1])
  })
  var sheet = getSheet()
  ensureInit(sheet)
  sheet.appendRow(stored)
  return null
}

/** Finds a ledger row by its Attempt ID — returns the replay payload the
    checkout endpoint needs (order id, total, razorpay ids, payment status)
    or null when the attempt id is unknown. */
function findAttemptAction(body) {
  var attemptId = fields(body).attemptId
  if (attemptId === '') throw new Error('findAttempt requires an attempt id')
  var sheet = getSheet()
  if (sheet.getLastRow() < 2) return null
  var values = sheet
    .getRange(2, COL.ATTEMPT_ID, sheet.getLastRow() - 1, 1)
    .getValues()
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0] || '') !== attemptId) continue
    var cells = sheet
      .getRange(i + 2, 1, 1, HEADERS.length)
      .getValues()[0]
    return {
      orderId: String(cells[COL.ORDER_ID - 1] || ''),
      total: Number(cells[COL.TOTAL - 1] || 0),
      razorpayOrderId: String(cells[COL.RZP_ORDER_ID - 1] || ''),
      razorpayPaymentId: String(cells[COL.RZP_PAYMENT_ID - 1] || ''),
      paymentStatus: String(cells[COL.PAYMENT_STATUS - 1] || '')
    }
  }
  return null
}

/** Locates the ledger row that carries a Razorpay order id — its 1-based
    row number and current payment status. One read of columns N..P. */
function findPaymentRow(sheet, razorpayOrderId) {
  if (sheet.getLastRow() < 2) return null
  var values = sheet
    .getRange(2, COL.RZP_ORDER_ID, sheet.getLastRow() - 1, 3)
    .getValues()
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0] || '') !== razorpayOrderId) continue
    return { rowNumber: i + 2, paymentStatus: String(values[i][2] || '') }
  }
  return null
}

/** Marks one order's payment as Paid — records the Razorpay payment id and
    flips the payment status from Draft to Paid. Absolute values, never
    increments. Never touches column Q: Order Status belongs to the
    studio's manual editing and is always preserved.
    Returns: updated | already-paid | missing. */
function markPaidAction(body) {
  var f = fields(body)
  if (f.razorpayOrderId === '' || f.razorpayPaymentId === '') {
    throw new Error('markPaid requires razorpayOrderId and razorpayPaymentId')
  }
  var sheet = getSheet()
  var found = findPaymentRow(sheet, f.razorpayOrderId)
  if (!found) return 'missing'
  if (found.paymentStatus === 'Paid') return 'already-paid'
  sheet.getRange(found.rowNumber, COL.RZP_PAYMENT_ID).setValue(f.razorpayPaymentId)
  sheet.getRange(found.rowNumber, COL.PAYMENT_STATUS).setValue('Paid')
  return 'updated'
}

/** Marks one order's payment as Failed — only a Draft row moves to Failed:
    a captured payment always outranks an attempt that bounced, and a later
    capture on the same order still lands Paid (markPaidAction only skips
    rows already Paid). Never touches column Q.
    Returns: failed | skipped | missing. */
function markFailedAction(body) {
  var f = fields(body)
  if (f.razorpayOrderId === '') throw new Error('markFailed requires razorpayOrderId')
  var sheet = getSheet()
  var found = findPaymentRow(sheet, f.razorpayOrderId)
  if (!found) return 'missing'
  if (found.paymentStatus !== 'Draft') return 'skipped'
  sheet.getRange(found.rowNumber, COL.PAYMENT_STATUS).setValue('Failed')
  return 'failed'
}
