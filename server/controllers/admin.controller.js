import User from "../models/User.js";
import Subscription from "../models/Subscription.js";
import Payment from "../models/Payment.js";
import AuditLog from "../models/AuditLog.js";
import { verifyAuditChain } from "../utils/audit.js";

/**
 * Admin-only reporting endpoints.
 *
 * Every query here is reachable only through admin.routes.js, which applies
 * authMiddleware + requireRole("admin"). Secrets (passwords, reset tokens,
 * MFA secrets, gateway keys) are never selected.
 */

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pagination = (query, defaultLimit = 20) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const pageMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});

export const getOverview = async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      verifiedUsers,
      activeSubscriptions,
      expiredSubscriptions,
      paid,
      refunded,
      securityEvents,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ emailVerified: true }),
      Subscription.countDocuments({
        status: "active",
        currentPeriodEnd: { $gt: new Date() },
      }),
      Subscription.countDocuments({ status: "expired" }),
      Payment.aggregate([
        { $match: { status: "paid" } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            total: { $sum: "$amountMinor" },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { refundedAmountMinor: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: "$refundedAmountMinor" } } },
      ]),
      AuditLog.countDocuments({
        category: { $in: ["security", "session"] },
        createdAt: { $gte: since },
      }),
    ]);

    return res.status(200).json({
      success: true,
      overview: {
        totalUsers,
        verifiedUsers,
        activeSubscriptions,
        expiredSubscriptions,
        paidPayments: paid[0]?.count || 0,
        paidTotalMinor: paid[0]?.total || 0,
        refundedTotalMinor: refunded[0]?.total || 0,
        securityEventsLast7Days: securityEvents,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listUsers = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);
    const search = String(req.query.search || "").trim();

    const filter = search
      ? {
          $or: [
            { email: new RegExp(escapeRegex(search), "i") },
            { fullName: new RegExp(escapeRegex(search), "i") },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(
          "fullName email role emailVerified registrationStatus mfaEnabled createdAt lastLoginAt"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      ...pageMeta(page, limit, total),
      users: users.map((user) => ({
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        emailVerified: Boolean(user.emailVerified),
        registrationStatus: user.registrationStatus || "active",
        mfaEnabled: Boolean(user.mfaEnabled),
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt || null,
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listSubscriptions = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);
    const status = String(req.query.status || "").trim();

    const filter = status ? { status } : {};

    const [subscriptions, total] = await Promise.all([
      Subscription.find(filter)
        .populate("user", "fullName email")
        .select(
          "user intervalMonths discountPct currency amountMinor status provider currentPeriodStart currentPeriodEnd createdAt"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Subscription.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      ...pageMeta(page, limit, total),
      subscriptions: subscriptions.map((subscription) => ({
        id: subscription._id,
        user: subscription.user
          ? { id: subscription.user._id, name: subscription.user.fullName, email: subscription.user.email }
          : null,
        intervalMonths: subscription.intervalMonths,
        discountPct: subscription.discountPct,
        currency: subscription.currency,
        amountMinor: subscription.amountMinor,
        status: subscription.status,
        provider: subscription.provider,
        currentPeriodEnd: subscription.currentPeriodEnd || null,
        createdAt: subscription.createdAt,
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listPayments = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);
    const status = String(req.query.status || "").trim();

    const filter = status ? { status } : {};

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate("user", "fullName email")
        .select(
          "user amountMinor currency method provider status receipt providerRef providerPaymentId refundedAmountMinor refundStatus paidAt createdAt"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Payment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      ...pageMeta(page, limit, total),
      payments: payments.map((payment) => ({
        id: payment._id,
        user: payment.user
          ? { id: payment.user._id, name: payment.user.fullName, email: payment.user.email }
          : null,
        amountMinor: payment.amountMinor,
        currency: payment.currency,
        method: payment.method,
        provider: payment.provider,
        status: payment.status,
        receipt: payment.receipt,
        orderId: payment.providerRef,
        gatewayPaymentId: payment.providerPaymentId,
        refundedAmountMinor: payment.refundedAmountMinor || 0,
        refundStatus: payment.refundStatus || "none",
        paidAt: payment.paidAt || null,
        createdAt: payment.createdAt,
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const verifyAuditIntegrity = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select("fullName email");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const result = await verifyAuditChain(user._id);

    return res.status(200).json({
      success: true,
      user: { id: user._id, name: user.fullName, email: user.email },
      ...result,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listSecurityEvents = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);

    const filter = { category: { $in: ["security", "session"] } };

    const [events, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("user", "fullName email")
        .select("user action category description ip userAgent createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      ...pageMeta(page, limit, total),
      events: events.map((event) => ({
        id: event._id,
        user: event.user
          ? { id: event.user._id, name: event.user.fullName, email: event.user.email }
          : null,
        action: event.action,
        category: event.category,
        description: event.description,
        ip: event.ip,
        createdAt: event.createdAt,
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
