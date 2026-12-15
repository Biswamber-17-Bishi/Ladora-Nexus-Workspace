import bcrypt from "bcrypt";

import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import Subscription from "../models/Subscription.js";
import generateToken from "../utils/generateToken.js";
import { recordAudit } from "../utils/audit.js";
import { BCRYPT_ROUNDS, validatePassword } from "../utils/password.js";
import { publicUser } from "../utils/serializeUser.js";
import { decryptSecret, encryptSecret } from "../utils/cryptoBox.js";
import { generateTotpSecret, totpUri, verifyTotp } from "../utils/totp.js";
import { revokeAllSessions } from "../services/session.service.js";
import { assignPrivacyCode, readPrivacyCode } from "../services/privacyCode.service.js";
import {
  generateRecoveryCodes,
  hashRecoveryCodes,
  remainingRecoveryCodes,
} from "../services/mfa.service.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const activeSubscription = async (userId) =>
  Subscription.findOne({
    user: userId,
    status: "active",
    currentPeriodEnd: { $gt: new Date() },
  })
    .sort({ currentPeriodEnd: -1 })
    .select("-metadata");

const profilePayload = async (user) => ({
  ...publicUser(user),
  subscription: await activeSubscription(user._id),
});

// Fields a user may edit from the profile page.
const EDITABLE_FIELDS = [
  "fullName",
  "phone",
  "bio",
  "country",
  "timezone",
  "language",
  "currency",
  "website",
  "avatar",
];

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: await profilePayload(user),
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================
// Update profile (any editable field, plus email with password check)
// ==========================
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const body = req.body || {};
    const changed = [];
    const rejected = [];

    for (const field of EDITABLE_FIELDS) {
      if (body[field] === undefined) continue;

      const value = String(body[field] ?? "").trim();
      if (value === String(user[field] ?? "")) continue;

      if (field === "fullName") {
        if (value.length < 2 || value.length > 80) {
          rejected.push("Full name must be 2–80 characters.");
          continue;
        }
      }

      if (field === "bio" && value.length > 600) {
        rejected.push("Bio must be 600 characters or fewer.");
        continue;
      }

      if (field === "website" && value && !/^https?:\/\//i.test(value)) {
        rejected.push("Website must start with http:// or https://.");
        continue;
      }

      if (field === "avatar" && value && !/^(https?:\/\/|data:image\/)/i.test(value)) {
        rejected.push("Avatar must be an image URL.");
        continue;
      }

      if (field === "currency" && !["USD", "INR"].includes(value)) {
        rejected.push("Currency must be USD or INR.");
        continue;
      }

      user[field] = value;
      changed.push(field);
    }

    // Email changes are sensitive: confirm with the current password.
    if (body.email !== undefined) {
      const email = String(body.email || "").trim().toLowerCase();

      if (email && email !== user.email) {
        if (!EMAIL_REGEX.test(email)) {
          rejected.push("Please provide a valid email address.");
        } else if (!body.currentPassword) {
          rejected.push("Enter your current password to change your email.");
        } else if (!(await bcrypt.compare(String(body.currentPassword), user.password))) {
          rejected.push("Your current password is incorrect.");
        } else if (await User.exists({ email, _id: { $ne: user._id } })) {
          rejected.push("That email is already registered.");
        } else {
          user.email = email;
          user.emailVerified = false;
          changed.push("email");
        }
      }
    }

    if (rejected.length) {
      return res.status(400).json({
        success: false,
        message: rejected[0],
        errors: rejected,
      });
    }

    if (!changed.length) {
      return res.status(200).json({
        success: true,
        message: "Nothing to update.",
        user: await profilePayload(user),
      });
    }

    await user.save();

    await recordAudit({
      userId: user._id,
      action: "profile.updated",
      category: "profile",
      description: `Profile updated (${changed.join(", ")})`,
      req,
      metadata: { fields: changed },
    });

    return res.status(200).json({
      success: true,
      message: "Profile updated.",
      user: await profilePayload(user),
    });
  } catch (error) {
    console.error(error);

    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: "That email is already registered." });
    }

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================
// Change password
// ==========================
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current and new password are required.",
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "The new password must be different from the current one.",
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (!(await bcrypt.compare(String(currentPassword), user.password))) {
      return res.status(400).json({
        success: false,
        message: "Your current password is incorrect.",
      });
    }

    const passwordError = validatePassword(newPassword, { email: user.email });
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    user.passwordChangedAt = new Date();
    // Invalidate every other session; a fresh token is returned below.
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await recordAudit({
      userId: user._id,
      action: "security.password_changed",
      category: "security",
      description: "Password changed",
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Password updated. Other sessions have been signed out.",
      token: generateToken(user._id, user.tokenVersion),
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================
// Sign out everywhere
// ==========================
export const logoutAllSessions = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Also mark the device records as revoked.
    await revokeAllSessions({
      userId: user._id,
      reason: "Signed out of all devices",
    });

    await recordAudit({
      userId: user._id,
      action: "session.signed_out_all",
      category: "session",
      description: "Signed out of all devices",
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Signed out of all devices.",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================
// Audit log (the user's own history only)
// ==========================
export const getAuditLog = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const categories = ["auth", "profile", "security", "billing", "data", "session"];

    const filter = { user: req.user.id };
    if (req.query.category && categories.includes(req.query.category)) {
      filter.category = req.query.category;
    }

    const [entries, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
      entries: entries.map((entry) => ({
        id: entry._id,
        action: entry.action,
        category: entry.category,
        description: entry.description,
        ip: entry.ip,
        userAgent: entry.userAgent,
        metadata: entry.metadata,
        createdAt: entry.createdAt,
      })),
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================
// Two-factor authentication (authenticator app)
// ==========================

export const getMfaStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "mfaEnabled mfaEnabledAt mfaRecoveryCodes"
    );

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    return res.status(200).json({
      success: true,
      enabled: Boolean(user.mfaEnabled),
      enabledAt: user.mfaEnabledAt || null,
      recoveryCodesRemaining: remainingRecoveryCodes(user.mfaRecoveryCodes),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const setupMfa = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if (user.mfaEnabled) {
      return res.status(400).json({
        success: false,
        message: "Two-factor authentication is already enabled.",
      });
    }

    const secret = generateTotpSecret();
    user.mfaSecretEncrypted = encryptSecret(secret);
    await user.save();

    return res.status(200).json({
      success: true,
      secret,
      otpauthUri: totpUri({ secret, account: user.email }),
      message:
        "Add the secret to your authenticator app, then confirm with a code.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const enableMfa = async (req, res) => {
  try {
    const code = String(req.body?.code || "").trim();
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if (!user.mfaSecretEncrypted) {
      return res.status(400).json({
        success: false,
        message: "Start the two-factor setup first.",
      });
    }

    let valid = false;
    try {
      valid = verifyTotp(decryptSecret(user.mfaSecretEncrypted), code);
    } catch {
      valid = false;
    }

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "That code is not valid. Check your authenticator app and try again.",
      });
    }

    // Recovery codes are shown once; only their hashes are stored.
    const recoveryCodes = generateRecoveryCodes();

    user.mfaEnabled = true;
    user.mfaEnabledAt = new Date();
    user.mfaRecoveryCodes = hashRecoveryCodes(recoveryCodes);
    await user.save();

    await recordAudit({
      userId: user._id,
      action: "security.mfa_enabled",
      category: "security",
      description: "Two-factor authentication enabled",
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Two-factor authentication enabled.",
      recoveryCodes,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Ladora Privacy Code (owner only)
// ==========================

export const getPrivacyCode = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    let privacyCode = "";
    try {
      privacyCode = readPrivacyCode(user);
    } catch {
      privacyCode = "";
    }

    return res.status(200).json({
      success: true,
      privacyCode,
      last4: user.privacyCodeLast4 || "",
      issuedAt: user.privacyCodeIssuedAt || null,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const regeneratePrivacyCode = async (req, res) => {
  try {
    const { password, mfaCode } = req.body || {};
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if (!password || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(400).json({ success: false, message: "Your password is incorrect." });
    }

    if (user.mfaEnabled) {
      let valid = false;
      try {
        valid = verifyTotp(decryptSecret(user.mfaSecretEncrypted), String(mfaCode || ""));
      } catch {
        valid = false;
      }

      if (!valid) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid authenticator code.",
        });
      }
    }

    const privacyCode = await assignPrivacyCode(user);
    await user.save();

    await recordAudit({
      userId: user._id,
      action: "security.privacy_code_regenerated",
      category: "security",
      description: "Ladora Privacy Code regenerated",
      req,
      metadata: { last4: user.privacyCodeLast4 },
    });

    return res.status(200).json({
      success: true,
      privacyCode,
      message:
        "New Privacy Code issued. The previous code no longer identifies your account.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const regenerateMfaRecoveryCodes = async (req, res) => {
  try {
    const { password, code } = req.body || {};
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if (!user.mfaEnabled) {
      return res.status(400).json({
        success: false,
        message: "Two-factor authentication is not enabled.",
      });
    }

    if (!password || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(400).json({ success: false, message: "Your password is incorrect." });
    }

    let valid = false;
    try {
      valid = verifyTotp(decryptSecret(user.mfaSecretEncrypted), String(code || ""));
    } catch {
      valid = false;
    }

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid authenticator code.",
      });
    }

    const recoveryCodes = generateRecoveryCodes();
    user.mfaRecoveryCodes = hashRecoveryCodes(recoveryCodes);
    await user.save();

    await recordAudit({
      userId: user._id,
      action: "security.mfa_recovery_regenerated",
      category: "security",
      description: "MFA recovery codes regenerated",
      req,
    });

    return res.status(200).json({
      success: true,
      message: "New recovery codes issued. The old codes no longer work.",
      recoveryCodes,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const disableMfa = async (req, res) => {
  try {
    const { password, code } = req.body || {};
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if (!user.mfaEnabled) {
      return res.status(400).json({
        success: false,
        message: "Two-factor authentication is not enabled.",
      });
    }

    if (!password || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(400).json({
        success: false,
        message: "Your password is incorrect.",
      });
    }

    let valid = false;
    try {
      valid = verifyTotp(decryptSecret(user.mfaSecretEncrypted), String(code || ""));
    } catch {
      valid = false;
    }

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid authenticator code.",
      });
    }

    user.mfaEnabled = false;
    user.mfaSecretEncrypted = "";
    user.mfaEnabledAt = undefined;
    user.mfaRecoveryCodes = [];
    await user.save();

    await recordAudit({
      userId: user._id,
      action: "security.mfa_disabled",
      category: "security",
      description: "Two-factor authentication disabled",
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Two-factor authentication disabled.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
