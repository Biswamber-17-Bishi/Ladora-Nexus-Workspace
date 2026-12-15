import mongoose from "mongoose";

export const AUDIT_CATEGORIES = [
  "auth",
  "profile",
  "security",
  "billing",
  "data",
  "session",
];

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Machine-readable event name, e.g. "auth.login" or "billing.subscription_active".
    action: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      enum: AUDIT_CATEGORIES,
      default: "auth",
      index: true,
    },

    // Human-readable summary shown in the profile activity log.
    description: {
      type: String,
      default: "",
      trim: true,
    },

    ip: {
      type: String,
      default: "",
    },

    userAgent: {
      type: String,
      default: "",
    },

    // Never store secrets here (passwords, tokens, card data).
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Tamper-evidence: each entry hashes the previous one (per user chain).
    prevHash: { type: String, default: "" },
    hash: { type: String, default: "" },

    // Retention: removed by the TTL index after this date.
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
