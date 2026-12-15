import bcrypt from "bcrypt";

import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import { recordAudit } from "../utils/audit.js";
import { BCRYPT_ROUNDS, validatePassword } from "../utils/password.js";
import { publicUser } from "../utils/serializeUser.js";
import { invalidateOtps, issueOtp, verifyOtp } from "../services/otp.service.js";
import { deliverOtp } from "../services/otpDelivery.service.js";
import { isSmsConfigured } from "../services/sms.service.js";
import { assignPrivacyCode } from "../services/privacyCode.service.js";

/**
 * OTP-verified registration.
 *
 * These endpoints are additive: the original /auth/register and /auth/login
 * flows are untouched, and only accounts still in a pending state are
 * affected.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+[1-9]\d{7,14}$/;

const OTP_TTL_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
export const normalizePhone = (phone) =>
  String(phone || "").replace(/[\s().-]/g, "");

const GENERIC_SENT = {
  success: true,
  message:
    "If this email can be registered, a verification code has been sent.",
};

const INVALID_CODE = {
  success: false,
  message: "Invalid or expired verification code.",
};

const sendOtp = async ({ user, channel, purpose, req }) => {
  const issued = await issueOtp({
    userId: user._id,
    email: user.email,
    purpose,
    channel,
    ttlMinutes: OTP_TTL_MINUTES,
    resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    ip: req.ip,
  });

  if (!issued.ok) return issued;

  const delivery = await deliverOtp({
    channel,
    email: user.email,
    phone: user.phone,
    otp: issued.otp,
    purpose,
    expiresInMinutes: OTP_TTL_MINUTES,
  });

  if (!delivery.sent) {
    // Never leave an undeliverable live code behind.
    await invalidateOtps({ email: user.email, purpose });
    return { ok: false, reason: "delivery_failed" };
  }

  return { ok: true, expiresInMinutes: OTP_TTL_MINUTES };
};

const deliverFailure = (res, result) => {
  if (result.reason === "cooldown") {
    res.set("Retry-After", String(result.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: `Please wait ${result.retryAfterSeconds}s before requesting another code.`,
    });
  }

  return res.status(503).json({
    success: false,
    message:
      "We could not send the verification code right now. Please try again later.",
  });
};

const finalizeRegistration = async (user, req) => {
  user.registrationStatus = "active";
  const privacyCode = await assignPrivacyCode(user);
  await user.save();

  const token = generateToken(user._id, user.tokenVersion);

  await recordAudit({
    userId: user._id,
    action: "auth.registration_verified",
    category: "auth",
    description: "Account verified and activated",
    req,
  });

  return {
    message: "Account verified.",
    token,
    user: publicUser(user),
    // Shown once to the owner; the dashboard can decrypt it later.
    privacyCode,
  };
};

// ==========================
// Request a registration OTP
// ==========================
export const requestRegistrationOtp = async (req, res) => {
  try {
    const { fullName, email, phone, password } = req.body || {};
    const name = String(fullName || "").trim();
    const normalizedEmail = normalizeEmail(email);
    const normalizedPhone = normalizePhone(phone);

    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email and password are required.",
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide a valid email address." });
    }

    if (normalizedPhone && !PHONE_REGEX.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Phone must include the country code, e.g. +919876543210.",
      });
    }

    const passwordError = validatePassword(password, { email: normalizedEmail });
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    let user = await User.findOne({ email: normalizedEmail });

    // Never reveal whether an active account exists.
    if (user && user.registrationStatus === "active") {
      return res.status(200).json(GENERIC_SENT);
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    if (user) {
      // Pending registration: allow a retry with fresh details.
      user.fullName = name;
      if (normalizedPhone) user.phone = normalizedPhone;
      user.password = hashedPassword;
      await user.save();
    } else {
      user = await User.create({
        fullName: name,
        email: normalizedEmail,
        phone: normalizedPhone,
        password: hashedPassword,
        registrationStatus: "pending_email",
        emailVerified: false,
      });
    }

    const result = await sendOtp({
      user,
      channel: "email",
      purpose: "registration_email",
      req,
    });

    if (!result.ok) return deliverFailure(res, result);

    return res.status(200).json({
      ...GENERIC_SENT,
      expiresInMinutes: result.expiresInMinutes,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Verify the email OTP
// ==========================
export const verifyRegistrationOtp = async (req, res) => {
  try {
    const { email, otp } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Email and code are required." });
    }

    const user = await User.findOne({
      email: normalizedEmail,
      registrationStatus: "pending_email",
    });

    if (!user) return res.status(400).json(INVALID_CODE);

    const result = await verifyOtp({
      email: normalizedEmail,
      purpose: "registration_email",
      otp,
    });

    if (!result.ok) return res.status(400).json(INVALID_CODE);

    user.emailVerified = true;

    // Optional second factor of registration: phone, when SMS is configured.
    if (user.phone && isSmsConfigured()) {
      const sms = await sendOtp({
        user,
        channel: "sms",
        purpose: "registration_phone",
        req,
      });

      if (sms.ok) {
        user.registrationStatus = "pending_phone";
        await user.save();

        await recordAudit({
          userId: user._id,
          action: "auth.email_verified",
          category: "auth",
          description: "Email verified; phone verification sent",
          req,
        });

        return res.status(200).json({
          success: true,
          phoneVerificationRequired: true,
          message: "Email verified. Enter the code sent to your phone.",
          expiresInMinutes: sms.expiresInMinutes,
        });
      }
    }

    const finalized = await finalizeRegistration(user, req);
    return res.status(200).json({ success: true, ...finalized });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Verify the phone OTP (optional step)
// ==========================
export const verifyPhoneOtp = async (req, res) => {
  try {
    const { email, otp } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Email and code are required." });
    }

    const user = await User.findOne({
      email: normalizedEmail,
      registrationStatus: "pending_phone",
    });

    if (!user) return res.status(400).json(INVALID_CODE);

    const result = await verifyOtp({
      email: normalizedEmail,
      purpose: "registration_phone",
      otp,
    });

    if (!result.ok) return res.status(400).json(INVALID_CODE);

    user.phoneVerified = true;

    const finalized = await finalizeRegistration(user, req);
    return res.status(200).json({ success: true, ...finalized });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// ==========================
// Resend the current step's code
// ==========================
export const resendRegistrationOtp = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body?.email);

    const user = await User.findOne({
      email: normalizedEmail,
      registrationStatus: { $in: ["pending_email", "pending_phone"] },
    });

    // Same response whether or not the account exists.
    if (!user) return res.status(200).json(GENERIC_SENT);

    const phoneStep = user.registrationStatus === "pending_phone";
    const result = await sendOtp({
      user,
      channel: phoneStep ? "sms" : "email",
      purpose: phoneStep ? "registration_phone" : "registration_email",
      req,
    });

    if (!result.ok) return deliverFailure(res, result);

    return res.status(200).json({
      ...GENERIC_SENT,
      expiresInMinutes: result.expiresInMinutes,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
