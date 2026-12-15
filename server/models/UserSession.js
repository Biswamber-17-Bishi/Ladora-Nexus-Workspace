import mongoose from "mongoose";

/**
 * One record per signed-in device/session.
 *
 * A session id is embedded in new JWTs, so a session can be revoked
 * individually (or all at once) even though JWTs are stateless.
 */
const userSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    sessionId: { type: String, required: true, unique: true },

    // Kept in sync with User.tokenVersion at sign-in time.
    tokenVersion: { type: Number, default: 0 },

    device: { type: String, default: "Unknown device" },
    browser: { type: String, default: "Unknown browser" },
    os: { type: String, default: "Unknown OS" },

    ip: { type: String, default: "" },

    // Only filled in when a reliable source provides it; never guessed.
    location: { type: String, default: "" },

    status: {
      type: String,
      enum: ["active", "revoked", "expired"],
      default: "active",
      index: true,
    },

    lastActiveAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: "" },
  },
  { timestamps: true }
);

userSessionSchema.index({ user: 1, status: 1, lastActiveAt: -1 });

const UserSession = mongoose.model("UserSession", userSessionSchema);

export default UserSession;
