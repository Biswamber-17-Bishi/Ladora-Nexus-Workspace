import { INTERVALS, PLAN, priceFor } from "../config/plans.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import Subscription from "../models/Subscription.js";

/**
 * Subscription plan catalog.
 *
 * config/plans.js remains the single source of truth for the approved
 * pricing; this service can persist a snapshot of it and read plans back.
 * Every amount is an integer in minor units (paise).
 */

export const planCodeFor = (months, currency = "INR") =>
  `nexus-pro-${months}m-${String(currency).toLowerCase()}`;

export const buildPlanRecords = (currency = "INR") =>
  INTERVALS.map((interval, index) => {
    const price = priceFor(currency, interval.months);

    return {
      code: planCodeFor(interval.months, currency),
      name: `${PLAN.name} · ${interval.label}`,
      months: interval.months,
      discountPct: interval.discountPct,
      currency,
      baseAmountMinor: price.gross,
      finalAmountMinor: price.total,
      monthlyPriceMinor: price.monthlyEquivalent,
      features: PLAN.features,
      active: true,
      sortOrder: index,
    };
  });

export const syncPlans = async (currency = "INR") => {
  const records = buildPlanRecords(currency);

  await SubscriptionPlan.bulkWrite(
    records.map((record) => ({
      updateOne: {
        filter: { code: record.code },
        update: { $set: record },
        upsert: true,
      },
    }))
  );

  return records;
};

export const listActivePlans = (currency = "INR") =>
  SubscriptionPlan.find({ active: true, currency })
    .sort({ sortOrder: 1 })
    .lean();

export const getPlanForMonths = (months, currency = "INR") =>
  SubscriptionPlan.findOne({
    months: Number(months),
    currency,
    active: true,
  }).lean();

/**
 * Server-side price check: the amount a client claims must match the
 * approved catalog price exactly.
 */
export const assertExpectedAmount = (months, currency, amountMinor) => {
  const price = priceFor(currency, months);

  if (!price) return { ok: false, reason: "unknown_plan" };
  if (Number(amountMinor) !== price.total) {
    return { ok: false, reason: "amount_mismatch", expected: price.total };
  }

  return { ok: true, price };
};

/**
 * Marks a payment as paid and activates (or extends) its subscription.
 *
 * Called only after a verified gateway confirmation (redirect verification
 * or a signature-checked webhook). The period starts at the end of an
 * existing active period so nothing is lost when a user buys early.
 */
export const activateSubscriptionFromPayment = async ({
  payment,
  subscription,
  providerRef = "",
  providerPaymentId = "",
  raw = {},
}) => {
  const now = new Date();

  const existing = await Subscription.findOne({
    user: payment.user,
    status: "active",
    currentPeriodEnd: { $gt: now },
    _id: { $ne: subscription._id },
  }).sort({ currentPeriodEnd: -1 });

  const start = existing?.currentPeriodEnd || now;
  const end = new Date(start);
  end.setMonth(end.getMonth() + subscription.intervalMonths);

  subscription.status = "active";
  subscription.currentPeriodStart = start;
  subscription.currentPeriodEnd = end;
  if (providerRef) subscription.providerRef = providerRef;
  await subscription.save();

  payment.status = "paid";
  payment.paidAt = now;
  if (providerRef && !payment.providerRef) payment.providerRef = providerRef;
  if (providerPaymentId) payment.providerPaymentId = providerPaymentId;
  payment.metadata = { ...(payment.metadata || {}), ...(raw || {}) };
  await payment.save();

  return { start, end };
};
