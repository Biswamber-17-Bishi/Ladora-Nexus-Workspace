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

    // Bumped on password change / "sign out everywhere"; old JWTs stop working.
    tokenVersion: { type: Number, default: 0 },

    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: Date,

    lastLoginAt: Date,
    lastLoginIp: { type: String, default: "" },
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