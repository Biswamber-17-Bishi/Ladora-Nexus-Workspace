import mongoose from "mongoose";

/**
 * Persisted subscription plan catalog.
 *
 * The approved prices live in config/plans.js (the source of truth). This
 * collection stores a snapshot of each plan so payments and subscriptions can
 * reference the exact duration, base amount, discount and final amount that
 * were charged at purchase time.
 */
const subscriptionPlanSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },

    name: { type: String, required: true, trim: true },

    months: { type: Number, required: true, enum: [1, 3, 6, 12] },

    discountPct: { type: Number, required: true, min: 0, max: 100 },

    currency: { type: String, enum: ["INR", "USD"], default: "INR" },

    // Money is always stored as integer minor units (paise / cents).
    baseAmountMinor: { type: Number, required: true, min: 0 },
    finalAmountMinor: { type: Number, required: true, min: 0 },
    monthlyPriceMinor: { type: Number, required: true, min: 0 },

    features: { type: [String], default: [] },

    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

subscriptionPlanSchema.index({ active: 1, sortOrder: 1 });

const SubscriptionPlan = mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

export default SubscriptionPlan;
