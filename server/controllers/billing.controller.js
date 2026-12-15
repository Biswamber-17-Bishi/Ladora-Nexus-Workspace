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
  verifyRazorpayPayment,
  verifyStripeSession,
} from "../services/payment.service.js";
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
    const now = new Date();
    const existing = await Subscription.findOne({
      user: req.user.id,
      status: "active",
      currentPeriodEnd: { $gt: now },
      _id: { $ne: subscription._id },
    }).sort({ currentPeriodEnd: -1 });

    const start = existing?.currentPeriodEnd || now;

    subscription.status = "active";
    subscription.currentPeriodStart = start;
    subscription.currentPeriodEnd = periodEnd(start, subscription.intervalMonths);
    subscription.providerRef = verified.providerRef || subscription.providerRef;
    await subscription.save();

    payment.status = "paid";
    payment.paidAt = now;
    payment.providerRef = verified.providerRef || payment.providerRef;
    payment.metadata = { ...(payment.metadata || {}), ...(verified.raw || {}) };
    await payment.save();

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
      })),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
