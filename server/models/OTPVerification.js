import mongoose from "mongoose";

export const OTP_PURPOSES = [
  "registration_email",
  "registration_phone",
  "login_risk",
  "password_reset",
  "privacy_code_regeneration",
];

/**
 * One-time codes. Only the HMAC hash is stored, never the code itself.
 *
 * Expiry is enforced in the service and the document is removed by a TTL
 * index shortly after `expiresAt`.
 */
const otpVerificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
      index: true,
    },

    purpose: { type: String, enum: OTP_PURPOSES, required: true, index: true },
    channel: { type: String, enum: ["email", "sms"], default: "email" },

    otpHash: { type: String, required: true },

    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },

    resendCount: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: Date.now },

    consumedAt: { type: Date, default: null },
    ip: { type: String, default: "" },
  },
  { timestamps: true }
);

otpVerificationSchema.index({ email: 1, purpose: 1, createdAt: -1 });
// Housekeeping only: the service checks expiresAt itself before verifying.
otpVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const OTPVerification = mongoose.model("OTPVerification", otpVerificationSchema);

export default OTPVerification;
