import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    plan: {
      type: String,
      default: "nexus-pro",
    },

    intervalMonths: {
      type: Number,
      enum: [1, 3, 6, 12],
      required: true,
    },

    discountPct: {
      type: Number,
      default: 0,
    },

    currency: {
      type: String,
      enum: ["USD", "INR"],
      default: "USD",
    },

    // Amount actually charged, in minor units (cents / paise).
    amountMinor: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "active", "expired", "cancelled", "suspended", "refunded"],
      default: "pending",
      index: true,
    },

    provider: {
      type: String,
      enum: ["demo", "stripe", "razorpay"],
      default: "demo",
    },

    providerRef: {
      type: String,
      default: "",
    },

    currentPeriodStart: Date,
    currentPeriodEnd: Date,

    cancelledAt: Date,
    // Keep access until the paid period ends after a cancellation.
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

subscriptionSchema.index({ user: 1, status: 1, currentPeriodEnd: -1 });

subscriptionSchema.methods.isActive = function isActive() {
  return (
    this.status === "active" &&
    this.currentPeriodEnd &&
    this.currentPeriodEnd > new Date()
  );
};

const Subscription = mongoose.model("Subscription", subscriptionSchema);

export default Subscription;
