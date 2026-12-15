# Ladora Nexus — Payment & Subscription System

Last updated: 2026-12-15

## 1. Overview

Ladora Nexus sells one product, **Nexus Pro**, in four billing periods. Payments
are processed by **Razorpay** (UPI, cards, net banking, wallets). The server is
the only source of truth for prices, payment status and subscription state.

Nothing in this system changes the behaviour of the 9 existing modules unless
subscription enforcement is explicitly enabled.

## 2. Pricing

Defined in `server/config/plans.js`.

| Plan | Months | Discount | Base price | Final price |
|---|---:|---:|---:|---:|
| Monthly | 1 | 0% | ₹300 | ₹300 |
| Quarterly | 3 | 5% | ₹900 | ₹855 |
| Half-yearly | 6 | 10% | ₹1,800 | ₹1,620 |
| Annual | 12 | 15% | ₹3,600 | ₹3,060 |

Rules:

- ₹300 per month is the base price; discounts apply to the total base amount.
- Every amount is an **integer in paise** (₹300 = `30000`).
- Prices are computed on the server. A client-supplied amount is only accepted
  if it equals the catalog price (`assertExpectedAmount`).
- A USD display price exists for the currency toggle, but INR is the primary
  currency (the default in the pricing UI) and the only approved pricing.
- `node scripts/sync-plans.js INR` optionally stores the catalog snapshot in
  MongoDB. The authoritative prices always come from `config/plans.js`.

## 3. Architecture

| Layer | Files |
|---|---|
| Pricing | `server/config/plans.js` |
| Plans | `server/models/SubscriptionPlan.js`, `server/services/subscription.service.js`, `server/scripts/sync-plans.js` |
| Payments | `server/models/Payment.js`, `server/models/PaymentEvent.js` |
| Gateway | `server/services/payment.service.js`, `server/services/paymentVerification.service.js` |
| Subscriptions | `server/models/Subscription.js`, `server/services/subscription.service.js` |
| API | `server/controllers/billing.controller.js`, `server/routes/billing.routes.js`, `server/routes/paymentWebhook.routes.js` |
| Receipts | `server/services/receipt.service.js` |
| Admin | `server/controllers/admin.controller.js`, `server/routes/admin.routes.js` |
| UI | `client/src/pages/pricing/PricingPage.jsx`, `client/src/components/billing/PlanPicker.jsx`, `client/src/components/profile/BillingSettings.jsx` |

## 4. Data models

**SubscriptionPlan** — snapshot of a plan: months, discount, currency, base and
final amount in paise, monthly equivalent, features.

**Subscription** — one per purchase: user, months, discount, currency, amount,
status (`pending`, `active`, `expired`, `cancelled`, `suspended`, `refunded`),
provider, gateway references, period start/end, cancellation.

**Payment** — one per checkout: user, subscription, amount, currency, method,
provider, status (`pending`, `paid`, `failed`, `refunded`), receipt number,
gateway order id, gateway payment id, refunded amount and refund status.

**PaymentEvent** — append-only gateway events with a **unique event id** (the
idempotency key), event type, payload hash and processing status.

## 5. Payment flows

### Checkout (redirect flow)

1. `POST /api/billing/checkout` with `intervalMonths`, `currency`, `method`.
2. The server validates the plan, computes the price, and creates a pending
   `Subscription` + `Payment`.
3. A Razorpay order is created (or a Stripe Checkout session when configured).
4. The browser completes the payment in the gateway checkout.

### Confirmation

- Razorpay: the server verifies the HMAC signature of
  `order_id|payment_id` with the key secret.
- Stripe: the server retrieves the Checkout Session and requires
  `payment_status = paid`.
- Only then is the payment marked paid and the subscription activated.

### Webhook (the authoritative path)

`POST /api/billing/webhook/razorpay`

1. The raw body is captured (mounted before the JSON parser).
2. `x-razorpay-signature` is verified with `RAZORPAY_WEBHOOK_SECRET`
   (timing-safe comparison).
3. The event id (`x-razorpay-event-id`, or the payload hash) is unique-deduped
   through `PaymentEvent`.
4. The matching payment is found by gateway order/payment id.
5. The gateway amount **and currency must match** the stored payment.
6. `activateSubscriptionFromPayment` marks the payment paid and activates or
   extends the subscription (new period starts at the end of an existing one).
7. Refund events update refunded amounts and mark the subscription refunded on
   a full refund; failed payments are marked failed.

A frontend redirect alone can never activate a subscription.

## 6. API endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/api/billing/plans` | Public |
| GET | `/api/billing/subscription` | User |
| GET | `/api/billing/entitlement` | User |
| GET | `/api/billing/payments` | User |
| POST | `/api/billing/checkout` | User (rate limited) |
| POST | `/api/billing/confirm` | User (rate limited) |
| POST | `/api/billing/cancel` | User |
| GET | `/api/billing/payments/:id/receipt` | Owner only |
| POST | `/api/billing/payments/:id/refund` | Admin only |
| POST | `/api/billing/webhook/razorpay` | Gateway signature |

## 7. Configuration (names only)

`PAYMENT_MODE`, `STRIPE_SECRET_KEY`, `RAZORPAY_KEY_ID`,
`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUBSCRIPTION_ENFORCEMENT`,
`CLIENT_ORIGIN`.

Never put gateway keys in client code. They are read from the server
environment only.

**Razorpay dashboard setup:** add the webhook URL
`https://<your-api-domain>/api/billing/webhook/razorpay`, select at least
`payment.captured`, `payment.failed`, `refund.created`, `refund.processed`, and
copy the generated secret into `RAZORPAY_WEBHOOK_SECRET`.

## 8. Refunds and receipts

- Refunds are admin-only and call the Razorpay refund API with the stored
  gateway payment id. Full refunds mark the payment and subscription refunded.
- Receipts are generated as PDFs on demand (`pdfkit`) and can only be
  downloaded by the payment owner.

## 9. Security summary

- Server-side pricing; no trust in client amounts.
- Redirect confirmation is verified with the gateway.
- Webhooks are signature-verified, deduplicated and amount-checked.
- No card numbers, CVV or gateway secrets are stored; only ids, amounts,
  statuses and receipts.
- Payment failures never touch user or module data.
- Admin endpoints are role-checked and audited.

## 10. Testing

See `SECURITY-TEST-REPORT.md`. Unit tests cover pricing, forged amounts,
webhook signatures and receipt generation; an integration run covered a signed
webhook, a replayed webhook and subscription activation.

## 11. Known limitations

- Real gateway payments were not tested (no live/sandbox keys in this
  environment); the demo provider is used locally.
- Cashfree is not implemented; Razorpay is the supported Indian gateway.
- No reconciliation job for gateway events missed while the server was down.
