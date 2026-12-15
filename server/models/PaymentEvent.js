import mongoose from "mongoose";

/**
 * Append-only record of gateway events (webhooks / callbacks).
 *
 * `eventId` is unique, which gives idempotency and duplicate-event protection:
 * a replayed webhook cannot be processed twice.
 */
const paymentEventSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ["razorpay", "cashfree", "stripe", "demo"],
      required: true,
      index: true,
    },

    // Gateway event id (or a stable hash when the gateway has none).
    eventId: { type: String, required: true, unique: true },

    type: { type: String, required: true, trim: true },

    orderId: { type: String, default: "", index: true },
    paymentId: { type: String, default: "" },

    // SHA-256 of the raw payload: proves what was received without storing
    // sensitive gateway data.
    payloadHash: { type: String, default: "" },

    status: {
      type: String,
      enum: ["processed", "ignored", "failed"],
      default: "processed",
      index: true,
    },

    processedAt: { type: Date, default: Date.now },

    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const PaymentEvent = mongoose.model("PaymentEvent", paymentEventSchema);

export default PaymentEvent;
