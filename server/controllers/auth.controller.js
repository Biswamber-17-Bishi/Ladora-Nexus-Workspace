import crypto from "node:crypto";

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import generateToken, {
  generateRiskToken,
  riskTokenSecret,
} from "../utils/generateToken.js";
import { recordAudit } from "../utils/audit.js";
import { BCRYPT_ROUNDS, validatePassword } from "../utils/password.js";
import { publicUser } from "../utils/serializeUser.js";
import { decryptSecret } from "../utils/cryptoBox.js";
import { verifyTotp } from "../utils/totp.js";
import { createSession } from "../services/session.service.js";
import { sendSecurityNoticeEmail } from "../services/email.service.js";
import { invalidateOtps, issueOtp, verifyOtp } from "../services/otp.service.js";
import { deliverOtp, deliveryStatus } from "../services/otpDelivery.service.js";
import {
  matchingRecoveryCode,
  remainingRecoveryCodes,
} from "../services/mfa.service.js";

// Basic email format check (server-side; the browser input alone is not enough)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const RESET_TOKEN_MINUTES = 30;

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const clientOrigin = () =>
  String(
    process.env.CLIENT_ORIGIN ||
      process.env.CLIENT_URL ||
      "http://localhost:5173"
  ).replace(/\/$/, "");

// Development convenience: expose the reset link in the response so the flow
// can be tested without an email provider. Never in production.
const canExposeResetLink = () =>
  process.env.NODE_ENV !== "production" ||
  String(process.env.EXPOSE_RESET_LINK || "").toLowerCase() === "true";

const hashResetToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

// ==========================
// Register User
// ==========================
export const register = async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      phone,
      acceptedTerms,
    } = req.body || {};

    const name = String(fullName || "").trim();
    const normalizedEmail = normalizeEmail(email);

    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email and password are required.",
      });
    }

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Full name must be between 2 and 80 characters.",
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    const passwordError = validatePassword(password, { email: normalizedEmail });
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const user = await User.create({
      fullName: name,
      email: normalizedEmail,
      phone: String(phone || "").trim(),
      password: hashedPassword,
      ...(acceptedTerms === true ? { termsAcceptedAt: new Date() } : {}),
    });

    await recordAudit({
      userId: user._id,
      action: "account.created",
      category: "auth",
      description: "Account created",
      req,
      metadata: { email: user.email },
    });

    // Sign the user in right away so they can pick a plan without a detour.
    const token = generateToken(user._id, user.tokenVersion);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: publicUser(user),
    });
  } catch (error) {
    console.error(error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email already registered",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const deviceHash = (req) =>
  crypto
    .createHash("sha256")
    .update(String(req?.headers?.["user-agent"] || ""))
    .digest("hex");

// Records the successful sign-in and issues a session-bound token.
const completeLogin = async (user, req) => {
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip || "";
  user.lastLoginDeviceHash = deviceHash(req);
  await user.save();

  const session = await createSession({
    userId: user._id,
    tokenVersion: user.tokenVersion,
    req,
  });

  return {
    token: generateToken(user._id, user.tokenVersion, session.sessionId),
    session,
  };
};

// ==========================
// Login User
// ==========================
export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail });

    // Same generic message for unknown email and wrong password so the API
    // cannot be used to discover which emails have accounts.
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      const retryAfter = Math.ceil((user.lockUntil - Date.now()) / 1000);
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({
        success: false,
        message: `Too many failed attempts. Try again in ${Math.ceil(retryAfter / 60)} minute(s).`,
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.failedLoginAttempts = 0;
        user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);

        await user.save();
        await recordAudit({
          userId: user._id,
          action: "auth.account_locked",
          category: "security",
          description: `Account locked for ${LOCK_MINUTES} minutes after repeated failed sign-ins`,
          req,
        });

        return res.status(429).json({
          success: false,
          message: `Too many failed attempts. Your account is locked for ${LOCK_MINUTES} minutes.`,
        });
      }

      await user.save();
      await recordAudit({
        userId: user._id,
        action: "auth.login_failed",
        category: "auth",
        description: "Failed sign-in attempt",
        req,
        metadata: { attempts: user.failedLoginAttempts },
      });

      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Accounts created through the OTP flow stay locked until verified.
    // Existing accounts default to "active", so nobody loses access.
    if (user.registrationStatus && user.registrationStatus !== "active") {
      return res.status(403).json({
        success: false,
        message:
          "Please verify your email address to finish creating your account.",
      });
    }

    // Second factor: authenticator-app code, or a single-use recovery code.
    if (user.mfaEnabled) {
      const mfaCode = String(req.body?.mfaCode || "").trim();
      let validCode = false;

      if (mfaCode && user.mfaSecretEncrypted) {
        try {
          validCode = verifyTotp(decryptSecret(user.mfaSecretEncrypted), mfaCode);
        } catch {
          validCode = false;
        }
      }

      let recoveryEntry = null;
      if (!validCode && mfaCode) {
        recoveryEntry = matchingRecoveryCode(user.mfaRecoveryCodes, mfaCode);

        if (recoveryEntry) {
          recoveryEntry.usedAt = new Date();
          await user.save();

          await recordAudit({
            userId: user._id,
            action: "security.mfa_recovery_used",
            category: "security",
            description: "Signed in with an MFA recovery code",
            req,
            metadata: {
              remaining: remainingRecoveryCodes(user.mfaRecoveryCodes),
            },
          });
        }
      }

      if (!validCode && !recoveryEntry) {
        await recordAudit({
          userId: user._id,
          action: mfaCode ? "auth.mfa_failed" : "auth.mfa_required",
          category: "security",
          description: mfaCode
            ? "Invalid two-factor code"
            : "Two-factor code required",
          req,
        });

        return res.status(401).json({
          success: false,
          mfaRequired: true,
          message: mfaCode
            ? "Invalid authentication code."
            : "Enter the code from your authenticator app.",
        });
      }
    }

    // New device/network signal (approximate; used only for risk decisions).
    const ip = req.ip || "";
    const currentDeviceHash = deviceHash(req);
    const newDevice =
      Boolean(user.lastLoginIp || user.lastLoginDeviceHash) &&
      (user.lastLoginIp !== ip || user.lastLoginDeviceHash !== currentDeviceHash);

    const riskOtpEnabled =
      String(process.env.RISK_OTP_ENABLED || "true").toLowerCase() !== "false";

    // Risk-based step-up: a code is required for a new device/network when
    // email delivery is available (a dev file counts only outside production).
    // The risk token alone cannot authenticate.
    const deliveryCapability = deliveryStatus();
    if (
      riskOtpEnabled &&
      newDevice &&
      (deliveryCapability.email || deliveryCapability.devFile)
    ) {
      const issued = await issueOtp({
        userId: user._id,
        email: user.email,
        purpose: "login_risk",
        channel: "email",
        ttlMinutes: 10,
        ip,
      });

      if (issued.ok) {
        const delivery = await deliverOtp({
          channel: "email",
          email: user.email,
          otp: issued.otp,
          purpose: "login_risk",
          expiresInMinutes: 10,
        });

        if (delivery.sent) {
          await recordAudit({
            userId: user._id,
            action: "auth.risk_otp_sent",
            category: "security",
            description: "Verification code sent for a new sign-in",
            req,
          });

          return res.status(200).json({
            success: true,
            riskOtpRequired: true,
            riskToken: generateRiskToken(user._id, user.tokenVersion),
            message:
              "We sent a verification code to your email for this new sign-in.",
          });
        }

        await invalidateOtps({ email: user.email, purpose: "login_risk" });
      }
    }

    const { token, session } = await completeLogin(user, req);

    await recordAudit({
      userId: user._id,
      action: "auth.login",
      category: "auth",
      description: newDevice ? "Signed in from a new device" : "Signed in",
      req,
      metadata: { newDevice, sessionId: session.sessionId },
    });

    if (newDevice) {
      await recordAudit({
        userId: user._id,
        action: "auth.new_device_login",
        category: "security",
        description: "New device or network sign-in",
        req,
      });

      // Fire-and-forget notice; never blocks the login.
      sendSecurityNoticeEmail({
        to: user.email,
        title: "New sign-in to your Ladora Nexus account",
        message:
          "If this was you, no action is needed. If not, change your password and sign out of all devices.",
        meta: { time: new Date().toISOString(), ip: req.ip || "unknown" },
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: publicUser(user),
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
// Complete a risk-based OTP challenge
// ==========================
export const verifyLoginOtp = async (req, res) => {
  try {
    const { riskToken, otp } = req.body || {};

    if (!riskToken || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Verification code is required." });
    }

    let decoded;
    try {
      decoded = jwt.verify(String(riskToken), riskTokenSecret());
    } catch {
      return res.status(401).json({
        success: false,
        message: "This verification has expired. Please sign in again.",
      });
    }

    if (decoded.purpose !== "login_risk") {
      return res.status(401).json({
        success: false,
        message: "This verification has expired. Please sign in again.",
      });
    }

    const user = await User.findById(decoded.id);

    if (!user || (Number(decoded.ver) || 0) !== (Number(user.tokenVersion) || 0)) {
      return res.status(401).json({
        success: false,
        message: "This verification has expired. Please sign in again.",
      });
    }

    const result = await verifyOtp({
      email: user.email,
      purpose: "login_risk",
      otp,
    });

    if (!result.ok) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    const { token } = await completeLogin(user, req);

    await recordAudit({
      userId: user._id,
      action: "auth.login",
      category: "auth",
      description: "Signed in after new-device verification",
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: publicUser(user),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Forgot password
// Always answers with the same message (no account enumeration).
// ==========================
export const forgotPassword = async (req, res) => {
  const genericMessage =
    "If an account exists for that email, a password reset link has been sent.";

  try {
    const email = normalizeEmail(req.body?.email);

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const user = await User.findOne({ email });
    let devResetUrl;

    if (user) {
      const token = crypto.randomBytes(32).toString("hex");

      user.resetPasswordTokenHash = hashResetToken(token);
      user.resetPasswordExpiresAt = new Date(
        Date.now() + RESET_TOKEN_MINUTES * 60 * 1000
      );
      await user.save();

      const resetUrl = `${clientOrigin()}/reset-password?token=${token}`;

      // No mail provider is wired up in this project yet. The link is logged
      // for the operator, and returned in non-production for easy testing.
      if (process.env.NODE_ENV !== "production") {
        console.log(`[password-reset] ${user.email}: ${resetUrl}`);
      }

      if (canExposeResetLink()) devResetUrl = resetUrl;

      await recordAudit({
        userId: user._id,
        action: "security.password_reset_requested",
        category: "security",
        description: "Password reset requested",
        req,
      });
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
      ...(devResetUrl ? { devResetUrl } : {}),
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
// Reset password with a token
// ==========================
export const resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body || {};

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required.",
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    const tokenHash = hashResetToken(token);

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "This reset link is invalid or has expired. Request a new one.",
      });
    }

    const passwordError = validatePassword(password, { email: user.email });
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.resetPasswordTokenHash = "";
    user.resetPasswordExpiresAt = undefined;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    await recordAudit({
      userId: user._id,
      action: "security.password_reset",
      category: "security",
      description: "Password reset completed",
      req,
    });

    // Log them in with the new credentials.
    const freshToken = generateToken(user._id, user.tokenVersion);

    return res.status(200).json({
      success: true,
      message: "Password updated. You are signed in.",
      token: freshToken,
      user: publicUser(user),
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
// Logout (audit only; the client drops its token)
// ==========================
export const logout = async (req, res) => {
  try {
    await recordAudit({
      userId: req.user?._id || req.user?.id,
      action: "auth.logout",
      category: "auth",
      description: "Signed out",
      req,
    });

    return res.status(200).json({ success: true, message: "Signed out." });
  } catch (error) {
    console.error(error);
    return res.status(200).json({ success: true });
  }
};
