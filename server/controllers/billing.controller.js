import crypto from "node:crypto";

import Subscription from "../models/Subscription.js";
import Payment from "../models/Payment.js";
import {
  PLAN,
  buildPlanCatalog,
  formatAmount,
  getInterval,
  isCurrency,
  priceFor,
} from "../config/plans.js";
import {
  availablePaymentMethods,
  createCheckout,
  paymentMode,
  refundRazorpayPayment,
  verifyRazorpayPayment,
  verifyStripeSession,
} from "../services/payment.service.js";
import {
  activateSubscriptionFromPayment,
} from "../services/subscription.service.js";
import {
  parseRazorpayEvent,
  verifyRazorpayWebhook,
} from "../services/paymentVerification.service.js";
import { buildReceiptDocument } from "../services/receipt.service.js";
import PaymentEvent from "../models/PaymentEvent.js";
import { enforcementEnabled } from "../middleware/entitlement.middleware.js";
import { recordAudit } from "../utils/audit.js";

const dayMs = 24 * 60 * 60 * 1000;

const expireStale = async (userId) => {
  await Subscription.updateMany(
    { user: userId, status: "active", currentPeriodEnd: { $lte: new Date() } },
    { $set: { status: "expired" } }
  );
};

const subscriptionSummary = (subscription) => {
  if (!subscription) return null;

  const active =
    subscription.status === "active" &&
    subscription.currentPeriodEnd &&
    subscription.currentPeriodEnd > new Date();

  return {
    id: subscription._id,
    plan: subscription.plan,
    planName: PLAN.name,
    status: active ? "active" : subscription.status,
    intervalMonths: subscription.intervalMonths,
    discountPct: subscription.discountPct,
    currency: subscription.currency,
    amountMinor: subscription.amountMinor,
    amountLabel: formatAmount(subscription.amountMinor, subscription.currency),
    provider: subscription.provider,
    currentPeriodStart: subscription.currentPeriodStart,
    currentPeriodEnd: subscription.currentPeriodEnd,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    cancelledAt: subscription.cancelledAt,
    daysRemaining:
      active && subscription.currentPeriodEnd
        ? Math.max(0, Math.ceil((subscription.currentPeriodEnd - Date.now()) / dayMs))
        : 0,
    active: Boolean(active),
  };
};

const latestSubscription = async (userId) => {
  await expireStale(userId);

  const active = await Subscription.findOne({
    user: userId,
    status: "active",
    currentPeriodEnd: { $gt: new Date() },
  }).sort({ currentPeriodEnd: -1 });

  if (active) return active;

  return Subscription.findOne({ user: userId }).sort({ createdAt: -1 });
};

const periodEnd = (start, months) => {
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);
  return end;
};

// ==========================
// Public catalog
// ==========================
export const getPlans = (req, res) => {
  const catalog = buildPlanCatalog();

  return res.status(200).json({
    success: true,
    ...catalog,
    paymentMethods: availablePaymentMethods(),
    paymentMode: paymentMode(),
    currenciesMeta: catalog.currencies,
  });
};

// ==========================
// Current subscription
// ==========================
export const getSubscription = async (req, res) => {
  try {
    const subscription = await latestSubscription(req.user.id);

    return res.status(200).json({
      success: true,
      subscription: subscriptionSummary(subscription),
      paymentMode: paymentMode(),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Start a checkout
// ==========================
export const checkout = async (req, res) => {
  let subscription = null;
  let payment = null;

  try {
    const intervalMonths = Number(req.body?.intervalMonths);
    const currency = String(req.body?.currency || "USD").toUpperCase();
    const methodId = String(req.body?.method || "card");

    const interval = getInterval(intervalMonths);
    if (!interval) {
      return res.status(400).json({
        success: false,
        message: "Choose a valid billing period (1, 3, 6 or 12 months).",
      });
    }

    if (!isCurrency(currency)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported currency. Use USD or INR.",
      });
    }

    const method = availablePaymentMethods().find((item) => item.id === methodId);
    if (!method) {
      return res.status(400).json({
        success: false,
        message: "That payment method is not available right now.",
      });
    }

    const price = priceFor(currency, intervalMonths);

    subscription = await Subscription.create({
      user: req.user.id,
      intervalMonths,
      discountPct: interval.discountPct,
      currency,
      amountMinor: price.total,
      provider: method.provider,
      status: "pending",
      metadata: { listPriceMinor: price.gross, savingsMinor: price.savings },
    });

    payment = await Payment.create({
      user: req.user.id,
      subscription: subscription._id,
      amountMinor: price.total,
      currency,
      method: method.id,
      provider: method.provider,
      status: "pending",
      receipt: `LX-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase()}`,
    });

    const result = await createCheckout({
      provider: method.provider,
      payment,
      subscription,
      user: req.user,
    });

    payment.providerRef = result.providerRef || "";
    subscription.providerRef = result.providerRef || "";

    const isDemo = result.mode === "demo";

    if (isDemo) {
      const start = new Date();
      subscription.status = "active";
      subscription.currentPeriodStart = start;
      subscription.currentPeriodEnd = periodEnd(start, intervalMonths);
      payment.status = "paid";
      payment.paidAt = start;
    }

    await Promise.all([subscription.save(), payment.save()]);

    await recordAudit({
      userId: req.user.id,
      action: isDemo ? "billing.subscription_active" : "billing.checkout_started",
      category: "billing",
      description: isDemo
        ? `Nexus Pro activated (${intervalMonths} months, test mode)`
        : `Checkout started for Nexus Pro (${intervalMonths} months)`,
      req,
      metadata: {
        amountMinor: price.total,
        currency,
        intervalMonths,
        provider: method.provider,
        mode: result.mode,
      },
    });

    return res.status(201).json({
      success: true,
      activated: isDemo,
      mode: result.mode,
      paymentId: payment._id,
      providerRef: result.providerRef,
      checkoutUrl: result.checkoutUrl || null,
      order: result.order || null,
      keyId: result.keyId || null,
      amountLabel: formatAmount(price.total, currency),
      currency,
      intervalMonths,
      method: method.id,
      subscription: isDemo ? subscriptionSummary(subscription) : null,
    });
  } catch (error) {
    console.error("Checkout failed:", error.message);

    // Do not leave dangling pending rows when the provider rejects the request.
    if (payment) await Payment.deleteOne({ _id: payment._id }).catch(() => {});
    if (subscription)
      await Subscription.deleteOne({ _id: subscription._id }).catch(() => {});

    return res.status(502).json({
      success: false,
      message:
        error.message || "The payment provider could not start the checkout.",
    });
  }
};

// ==========================
// Confirm a provider payment
// ==========================
export const confirmPayment = async (req, res) => {
  try {
    const {
      paymentId,
      sessionId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = req.body || {};

    if (!paymentId) {
      return res
        .status(400)
        .json({ success: false, message: "paymentId is required." });
    }

    const payment = await Payment.findOne({ _id: paymentId, user: req.user.id });
    if (!payment) {
      return res
        .status(404)
        .json({ success: false, message: "Payment not found." });
    }

    const subscription = await Subscription.findOne({
      _id: payment.subscription,
      user: req.user.id,
    });

    if (!subscription) {
      return res
        .status(404)
        .json({ success: false, message: "Subscription not found." });
    }

    // Idempotent: a repeated confirm just returns the current state.
    if (payment.status === "paid") {
      return res.status(200).json({
        success: true,
        alreadyConfirmed: true,
        subscription: subscriptionSummary(await latestSubscription(req.user.id)),
      });
    }

    if (payment.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This payment can no longer be confirmed.",
      });
    }

    let verified;

    if (payment.provider === "stripe") {
      if (!sessionId) {
        return res
          .status(400)
          .json({ success: false, message: "sessionId is required." });
      }
      if (payment.providerRef && sessionId !== payment.providerRef) {
        return res
          .status(400)
          .json({ success: false, message: "Checkout session mismatch." });
      }
      verified = await verifyStripeSession(sessionId, payment._id);
    } else if (payment.provider === "razorpay") {
      if (!razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({
          success: false,
          message: "Razorpay payment id and signature are required.",
        });
      }
      if (razorpayOrderId && razorpayOrderId !== payment.providerRef) {
        return res
          .status(400)
          .json({ success: false, message: "Payment order mismatch." });
      }
      verified = verifyRazorpayPayment({
        orderId: payment.providerRef,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
      });
    } else if (paymentMode() === "demo") {
      verified = { providerRef: payment.providerRef, raw: { mode: "demo" } };
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Unsupported payment provider." });
    }

    // Extend from the end of an existing paid period instead of cutting it off.
    await activateSubscriptionFromPayment({
      payment,
      subscription,
      providerRef: payment.providerRef,
      providerPaymentId:
        payment.provider === "razorpay" ? String(razorpayPaymentId || "") : "",
      raw: verified.raw || {},
    });

    await recordAudit({
      userId: req.user.id,
      action: "billing.subscription_active",
      category: "billing",
      description: `Nexus Pro active (${subscription.intervalMonths} months)`,
      req,
      metadata: {
        amountMinor: payment.amountMinor,
        currency: payment.currency,
        provider: payment.provider,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Payment confirmed. Nexus Pro is active.",
      subscription: subscriptionSummary(subscription),
    });
  } catch (error) {
    console.error("Confirm payment failed:", error.message);
    return res.status(400).json({
      success: false,
      message: error.message || "Could not confirm the payment.",
    });
  }
};

// ==========================
// Cancel (access continues until the paid period ends)
// ==========================
export const cancelSubscription = async (req, res) => {
  try {
    await expireStale(req.user.id);

    const subscription = await Subscription.findOne({
      user: req.user.id,
      status: "active",
      currentPeriodEnd: { $gt: new Date() },
    }).sort({ currentPeriodEnd: -1 });

    if (!subscription) {
      return res
        .status(404)
        .json({ success: false, message: "No active subscription to cancel." });
    }

    if (!subscription.cancelAtPeriodEnd) {
      subscription.cancelAtPeriodEnd = true;
      subscription.cancelledAt = new Date();
      await subscription.save();

      await recordAudit({
        userId: req.user.id,
        action: "billing.subscription_cancelled",
        category: "billing",
        description: "Subscription set to cancel at period end",
        req,
        metadata: { currentPeriodEnd: subscription.currentPeriodEnd },
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Subscription cancelled. You keep access until the end of the paid period.",
      subscription: subscriptionSummary(subscription),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Payment history
// ==========================
export const getPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("subscription", "plan intervalMonths currency amountMinor")
      .lean();

    return res.status(200).json({
      success: true,
      payments: payments.map((payment) => ({
        id: payment._id,
        amountMinor: payment.amountMinor,
        amountLabel: formatAmount(payment.amountMinor, payment.currency),
        currency: payment.currency,
        method: payment.method,
        provider: payment.provider,
        status: payment.status,
        receipt: payment.receipt,
        paidAt: payment.paidAt,
        createdAt: payment.createdAt,
        intervalMonths: payment.subscription?.intervalMonths || null,
        refundedAmountMinor: payment.refundedAmountMinor || 0,
        refundStatus: payment.refundStatus || "none",
      })),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Entitlement status (for the UI)
// ==========================
export const getEntitlement = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      user: req.user.id,
      status: "active",
      currentPeriodEnd: { $gt: new Date() },
    }).sort({ currentPeriodEnd: -1 });

    return res.status(200).json({
      success: true,
      enforcement: enforcementEnabled(),
      active: Boolean(subscription) || req.user.role === "admin",
      admin: req.user.role === "admin",
      subscription: subscriptionSummary(subscription),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Gateway webhook (raw body, signature verified)
// ==========================
export const handlePaymentWebhook = async (req, res) => {
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(req.body || "");

  try {
    const verification = verifyRazorpayWebhook({
      rawBody,
      signature: req.headers["x-razorpay-signature"],
    });

    if (!verification.ok) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature.",
      });
    }

    const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
    // The gateway event id makes replays detectable; the hash is the fallback.
    const eventId = String(req.headers["x-razorpay-event-id"] || payloadHash);

    if (await PaymentEvent.exists({ eventId })) {
      return res.status(200).json({ success: true, duplicate: true });
    }

    let parsed;
    try {
      parsed = parseRazorpayEvent(rawBody);
    } catch {
      return res
        .status(400)
        .json({ success: false, message: "Malformed webhook payload." });
    }

    const { event, payment: gatewayPayment, refund } = parsed;

    let payment = null;
    let subscription = null;
    let status = "ignored";

    if (gatewayPayment?.order_id) {
      payment = await Payment.findOne({ providerRef: gatewayPayment.order_id });
    }
    if (!payment && gatewayPayment?.id) {
      payment = await Payment.findOne({ providerPaymentId: gatewayPayment.id });
    }
    if (!payment && refund?.payment_id) {
      payment = await Payment.findOne({ providerPaymentId: refund.payment_id });
    }
    if (payment) subscription = await Subscription.findById(payment.subscription);

    if (payment && subscription && ["payment.captured", "order.paid"].includes(event)) {
      const amountMatches = Number(gatewayPayment?.amount) === payment.amountMinor;
      const currencyMatches =
        String(gatewayPayment?.currency || "").toUpperCase() === payment.currency;

      if (!amountMatches || !currencyMatches) {
        // A gateway event must never change what the user agreed to pay.
        status = "failed";
        await recordAudit({
          userId: payment.user,
          action: "billing.webhook_amount_mismatch",
          category: "billing",
          description: "Webhook amount did not match the stored payment",
          req,
          metadata: {
            event,
            gatewayAmount: gatewayPayment?.amount,
            expectedAmount: payment.amountMinor,
          },
        });
      } else if (payment.status === "paid") {
        status = "ignored"; // duplicate activation
      } else {
        await activateSubscriptionFromPayment({
          payment,
          subscription,
          providerRef: gatewayPayment.order_id,
          providerPaymentId: gatewayPayment.id,
          raw: { webhookEvent: event },
        });
        status = "processed";

        await recordAudit({
          userId: payment.user,
          action: "billing.subscription_active",
          category: "billing",
          description: `Nexus Pro active (${subscription.intervalMonths} months, verified webhook)`,
          req,
          metadata: { provider: "razorpay", event },
        });
      }
    } else if (payment && event === "payment.failed") {
      if (payment.status === "pending") {
        payment.status = "failed";
        await payment.save();

        await recordAudit({
          userId: payment.user,
          action: "billing.payment_failed",
          category: "billing",
          description: "Payment failed at the gateway",
          req,
        });
      }
      status = "processed";
    } else if (payment && event.startsWith("refund.")) {
      const refundAmount = Number(refund?.amount || 0);

      payment.refundedAmountMinor = Math.min(
        payment.amountMinor,
        (payment.refundedAmountMinor || 0) + refundAmount
      );
      payment.refundStatus = event === "refund.processed" ? "processed" : "requested";
      payment.refundReference = refund?.id || payment.refundReference;
      if (payment.refundedAmountMinor >= payment.amountMinor) {
        payment.status = "refunded";
      }
      await payment.save();

      if (
        subscription &&
        payment.refundedAmountMinor >= payment.amountMinor
      ) {
        subscription.status = "refunded";
        await subscription.save();
      }

      status = "processed";

      await recordAudit({
        userId: payment.user,
        action: "billing.refund_webhook",
        category: "billing",
        description: `Refund event received (${event})`,
        req,
        metadata: { refundId: refund?.id || "", amount: refundAmount },
      });
    }

    await PaymentEvent.create({
      provider: "razorpay",
      eventId,
      type: event,
      orderId: gatewayPayment?.order_id || "",
      paymentId: gatewayPayment?.id || refund?.payment_id || "",
      payloadHash,
      status,
      metadata: { payment: payment?._id || null },
    });

    return res.status(200).json({ success: true, status });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(200).json({ success: true, duplicate: true });
    }

    console.error("Payment webhook failed:", error.message);

    return res.status(500).json({ success: false });
  }
};

// ==========================
// Receipt (owner only)
// ==========================
export const downloadReceipt = async (req, res) => {
  try {
    const payment = await Payment.findOne({
      _id: req.params.paymentId,
      user: req.user.id,
    }).populate("subscription");

    if (!payment) {
      return res
        .status(404)
        .json({ success: false, message: "Payment not found." });
    }

    if (!["paid", "refunded"].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: "A receipt is available only for completed payments.",
      });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="receipt-${payment.receipt || payment._id}.pdf"`
    );

    const doc = buildReceiptDocument({
      payment,
      subscription: payment.subscription,
      user: req.user,
    });

    doc.pipe(res);
  } catch (error) {
    console.error(error);

    if (!res.headersSent) {
      return res
        .status(500)
        .json({ success: false, message: "Internal Server Error" });
    }

    return res.end();
  }
};

// ==========================
// Refund (admin only)
// ==========================
export const refundPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId).populate(
      "subscription"
    );

    if (!payment) {
      return res
        .status(404)
        .json({ success: false, message: "Payment not found." });
    }

    if (payment.status !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Only paid payments can be refunded.",
      });
    }

    const remaining =
      payment.amountMinor - (payment.refundedAmountMinor || 0);
    const amountMinor = Number(req.body?.amountMinor ?? remaining);

    if (
      !Number.isInteger(amountMinor) ||
      amountMinor <= 0 ||
      amountMinor > remaining
    ) {
      return res.status(400).json({
        success: false,
        message: `Refund amount must be between 1 and ${remaining} paise.`,
      });
    }

    let result;

    if (payment.provider === "demo") {
      result = {
        refundId: `demo_refund_${crypto.randomBytes(6).toString("hex")}`,
        amountMinor,
        status: "processed",
      };
    } else if (payment.provider === "razorpay") {
      if (!payment.providerPaymentId) {
        return res.status(400).json({
          success: false,
          message: "This payment has no gateway payment id to refund.",
        });
      }

      result = await refundRazorpayPayment({
        paymentId: payment.providerPaymentId,
        amountMinor,
        notes: { reason: String(req.body?.reason || "admin refund") },
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Refunds are not supported for this provider yet.",
      });
    }

    payment.refundedAmountMinor =
      (payment.refundedAmountMinor || 0) + amountMinor;
    payment.refundStatus = "processed";
    payment.refundReference = result.refundId;

    if (payment.refundedAmountMinor >= payment.amountMinor) {
      payment.status = "refunded";

      if (payment.subscription) {
        await Subscription.updateOne(
          { _id: payment.subscription._id || payment.subscription },
          { $set: { status: "refunded" } }
        );
      }
    }

    await payment.save();

    await recordAudit({
      userId: payment.user,
      action: "billing.refund_processed",
      category: "billing",
      description: `Refund of ${formatAmount(amountMinor, payment.currency)} processed`,
      req,
      metadata: { refundId: result.refundId, amountMinor },
    });

    return res.status(200).json({
      success: true,
      message: "Refund processed.",
      refundId: result.refundId,
      refundedAmountMinor: payment.refundedAmountMinor,
    });
  } catch (error) {
    console.error("Refund failed:", error.message);

    return res.status(502).json({
      success: false,
      message: error.message || "Could not process the refund.",
    });
  }
};
