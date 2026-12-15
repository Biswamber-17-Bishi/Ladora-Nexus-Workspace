import crypto from "node:crypto";

import { PAYMENT_METHODS, formatAmount } from "../config/plans.js";

// ==========================
// Payment providers
//
// The app talks to providers over their HTTP APIs (no SDK dependency).
// - Stripe  : hosted Checkout (cards, wallets, and whatever methods the
//             account enables). We create a session and verify it after the
//             redirect.
// - Razorpay: Orders API (UPI, net banking, wallets, cards for India). The
//             browser opens Razorpay Checkout and we verify the signature.
// - demo    : no provider keys configured. Only allowed outside production
//             (or with PAYMENT_MODE=demo) so a real deployment can never
//             grant a paid plan for free.
// ==========================

const STRIPE_KEY = () => String(process.env.STRIPE_SECRET_KEY || "").trim();
const RAZORPAY_ID = () => String(process.env.RAZORPAY_KEY_ID || "").trim();
const RAZORPAY_SECRET = () => String(process.env.RAZORPAY_KEY_SECRET || "").trim();

export const paymentMode = () => {
  const explicit = String(process.env.PAYMENT_MODE || "").toLowerCase();
  if (explicit === "demo" || explicit === "live") return explicit;
  return process.env.NODE_ENV === "production" ? "live" : "demo";
};

export const providerConfigured = (provider) => {
  if (provider === "stripe") return Boolean(STRIPE_KEY());
  if (provider === "razorpay") return Boolean(RAZORPAY_ID() && RAZORPAY_SECRET());
  return false;
};

/** Methods the current deployment can actually take money with. */
export const availablePaymentMethods = () => {
  if (paymentMode() === "demo") {
    return PAYMENT_METHODS.map((method) => ({ ...method, provider: "demo" }));
  }

  return PAYMENT_METHODS.filter((method) => providerConfigured(method.provider));
};

const clientOrigin = () =>
  String(process.env.CLIENT_ORIGIN || "http://localhost:5173").replace(/\/$/, "");

const readError = async (response, fallback) => {
  let detail = "";
  try {
    const payload = await response.json();
    detail = payload?.error?.message || payload?.error?.description || "";
  } catch {
    /* non-JSON error body */
  }
  return `${fallback} (${response.status})${detail ? `: ${detail}` : ""}`;
};

const stripeCheckout = async ({ payment, subscription, user, label }) => {
  const params = new URLSearchParams({
    mode: "payment",
    success_url: `${clientOrigin()}/dashboard/profile?tab=billing&payment=success&paymentId=${payment._id}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientOrigin()}/dashboard/profile?tab=billing&payment=cancelled&paymentId=${payment._id}`,
    customer_email: user.email,
    client_reference_id: String(payment._id),
    "metadata[paymentId]": String(payment._id),
    "metadata[userId]": String(user._id),
    "metadata[subscriptionId]": String(subscription._id),
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": payment.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(payment.amountMinor),
    "line_items[0][price_data][product_data][name]": label,
  });

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRIPE_KEY()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Stripe could not start the checkout"));
  }

  const session = await response.json();

  return { mode: "stripe", providerRef: session.id, checkoutUrl: session.url };
};

const razorpayOrder = async ({ payment, user, label }) => {
  const auth = Buffer.from(`${RAZORPAY_ID()}:${RAZORPAY_SECRET()}`).toString("base64");

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: payment.amountMinor,
      currency: payment.currency,
      receipt: `rcpt_${String(payment._id).slice(-20)}`,
      notes: {
        paymentId: String(payment._id),
        userId: String(user._id),
        product: label,
      },
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Razorpay could not create the order"));
  }

  const order = await response.json();

  return {
    mode: "razorpay",
    providerRef: order.id,
    order: { id: order.id, amount: order.amount, currency: order.currency },
    keyId: RAZORPAY_ID(),
  };
};

/**
 * Start a checkout. Returns either a redirect URL (Stripe), embedded checkout
 * order details (Razorpay) or an instant demo activation marker.
 */
export const createCheckout = async ({ provider, payment, subscription, user }) => {
  const label = `Nexus Pro · ${subscription.intervalMonths} month${
    subscription.intervalMonths === 1 ? "" : "s"
  } (${formatAmount(payment.amountMinor, payment.currency)})`;

  if (provider === "demo") {
    if (paymentMode() === "live") {
      throw new Error("No payment provider is configured. Set STRIPE_SECRET_KEY or RAZORPAY keys.");
    }

    return {
      mode: "demo",
      providerRef: `demo_${crypto.randomBytes(8).toString("hex")}`,
    };
  }

  if (provider === "stripe") return stripeCheckout({ payment, subscription, user, label });
  if (provider === "razorpay") return razorpayOrder({ payment, user, label });

  throw new Error("Unsupported payment provider.");
};

export const verifyStripeSession = async (sessionId, paymentId) => {
  const response = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    {
      headers: { Authorization: `Bearer ${STRIPE_KEY()}` },
      signal: AbortSignal.timeout(20_000),
    }
  );

  if (!response.ok) {
    throw new Error(await readError(response, "Stripe could not verify the payment"));
  }

  const session = await response.json();
  const matches =
    session.metadata?.paymentId === String(paymentId) ||
    session.client_reference_id === String(paymentId);

  if (!matches) {
    throw new Error("This payment does not belong to your checkout.");
  }

  if (session.payment_status !== "paid") {
    throw new Error("The payment has not completed yet.");
  }

  return { providerRef: session.id, raw: { paymentStatus: session.payment_status } };
};

export const refundRazorpayPayment = async ({
  paymentId,
  amountMinor,
  notes = {},
}) => {
  if (!providerConfigured("razorpay")) {
    throw new Error("Razorpay is not configured.");
  }

  const auth = Buffer.from(`${RAZORPAY_ID()}:${RAZORPAY_SECRET()}`).toString("base64");

  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: amountMinor, notes }),
      signal: AbortSignal.timeout(20_000),
    }
  );

  if (!response.ok) {
    throw new Error(await readError(response, "Razorpay could not process the refund"));
  }

  const refund = await response.json();

  return {
    refundId: refund.id,
    amountMinor: refund.amount,
    status: refund.status,
  };
};

export const verifyRazorpayPayment = ({ orderId, paymentId, signature }) => {
  const secret = RAZORPAY_SECRET();
  if (!secret) throw new Error("Razorpay is not configured.");

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const received = String(signature || "");
  const valid =
    received.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received));

  if (!valid) throw new Error("The payment signature could not be verified.");

  return { providerRef: paymentId, raw: { orderId, paymentId } };
};
