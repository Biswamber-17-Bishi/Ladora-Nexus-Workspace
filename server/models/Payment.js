import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    },

    amountMinor: {
      type: Number,
      required: true,
    },

    currency: {
      type: String,
      enum: ["USD", "INR"],
      default: "USD",
    },

    method: {
      type: String,
      default: "card",
    },

    provider: {
      type: String,
      enum: ["demo", "stripe", "razorpay"],
      default: "demo",
    },

    // Gateway order id (created at checkout).
    providerRef: {
      type: String,
      default: "",
    },

    // Gateway payment id (set after a verified capture; used for refunds).
    providerPaymentId: {
      type: String,
      default: "",
    },

    refundedAmountMinor: { type: Number, default: 0 },
    refundStatus: {
      type: String,
      enum: ["none", "requested", "processed", "failed"],
      default: "none",
    },
    refundReference: { type: String, default: "" },

    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      index: true,
    },

    receipt: {
      type: String,
      default: "",
    },

    paidAt: Date,

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

paymentSchema.index({ user: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
