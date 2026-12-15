import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    avatar: {
      type: String,
      default: "",
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    // ----- Profile -----
    phone: { type: String, trim: true, default: "", maxlength: 32 },
    bio: { type: String, trim: true, default: "", maxlength: 600 },
    country: { type: String, trim: true, default: "", maxlength: 80 },
    timezone: { type: String, trim: true, default: "UTC", maxlength: 80 },
    language: { type: String, trim: true, default: "en", maxlength: 16 },
    currency: { type: String, enum: ["USD", "INR"], default: "USD" },
    website: { type: String, trim: true, default: "", maxlength: 200 },

    // ----- Account & security -----
    emailVerified: { type: Boolean, default: false },
    termsAcceptedAt: Date,

    // ----- Registration verification -----
    // "active" is the default so every existing account keeps working.
    registrationStatus: {
      type: String,
      enum: ["active", "pending_email", "pending_phone"],
      default: "active",
    },
    phoneVerified: { type: Boolean, default: false },

    // ----- Ladora Privacy Code (support code; never an auth factor) -----
    // The hash (sparse + unique) proves uniqueness without storing plaintext.
    privacyCodeHash: { type: String, index: { unique: true, sparse: true } },
    privacyCodeEncrypted: { type: String, default: "" },
    privacyCodeLast4: { type: String, default: "" },
    privacyCodeIssuedAt: Date,

    // ----- Multi-factor authentication (TOTP) -----
    mfaEnabled: { type: Boolean, default: false },
    mfaSecretEncrypted: { type: String, default: "" },
    mfaEnabledAt: Date,
    // Single-use recovery codes: only HMAC hashes are stored.
    mfaRecoveryCodes: [
      {
        _id: false,
        hash: { type: String, required: true },
        usedAt: { type: Date, default: null },
      },
    ],

    // Bumped on password change / "sign out everywhere"; old JWTs stop working.
    tokenVersion: { type: Number, default: 0 },

    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: Date,

    lastLoginAt: Date,
    lastLoginIp: { type: String, default: "" },
    // SHA-256 of the last User-Agent: a privacy-safe "new device" signal.
    lastLoginDeviceHash: { type: String, default: "" },
    passwordChangedAt: Date,

    // Only the SHA-256 hash of a reset token is stored, never the token itself.
    resetPasswordTokenHash: { type: String, default: "" },
    resetPasswordExpiresAt: Date,
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;