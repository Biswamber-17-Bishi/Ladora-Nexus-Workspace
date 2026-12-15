import bcrypt from "bcrypt";

import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import Subscription from "../models/Subscription.js";
import generateToken from "../utils/generateToken.js";
import { recordAudit } from "../utils/audit.js";
import { BCRYPT_ROUNDS, validatePassword } from "../utils/password.js";
import { publicUser } from "../utils/serializeUser.js";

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
