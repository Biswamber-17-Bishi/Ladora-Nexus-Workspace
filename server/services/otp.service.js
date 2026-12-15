import OTPVerification from "../models/OTPVerification.js";
import { generateOtp, hashOtp, verifyOtpHash } from "../utils/otp.js";

/**
 * Issue and verify one-time codes.
 *
 * The plain code is returned to the caller ONLY so it can be handed to the
 * delivery provider. It must never be logged or sent to the client.
 */

export const OTP_DEFAULTS = {
  ttlMinutes: 10,
  maxAttempts: 5,
  resendCooldownSeconds: 60,
};

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const otpContext = (email, purpose) => `${normalizeEmail(email)}:${purpose}`;

export const issueOtp = async ({
  userId = null,
  email,
  purpose,
  channel = "email",
  ttlMinutes = OTP_DEFAULTS.ttlMinutes,
  maxAttempts = OTP_DEFAULTS.maxAttempts,
  resendCooldownSeconds = OTP_DEFAULTS.resendCooldownSeconds,
  ip = "",
}) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) throw new Error("An email is required to issue an OTP.");

  const now = new Date();
  const latest = await OTPVerification.findOne({
    email: normalizedEmail,
    purpose,
  }).sort({ createdAt: -1 });

  if (latest && now - latest.lastSentAt < resendCooldownSeconds * 1000) {
    const retryAfterSeconds = Math.ceil(
      (resendCooldownSeconds * 1000 - (now - latest.lastSentAt)) / 1000
    );
    return { ok: false, reason: "cooldown", retryAfterSeconds };
  }

  // A new code invalidates every older pending code for this context.
  await OTPVerification.updateMany(
    { email: normalizedEmail, purpose, consumedAt: null },
    { $set: { consumedAt: now } }
  );

  const otp = generateOtp();

  const record = await OTPVerification.create({
    user: userId,
    email: normalizedEmail,
    purpose,
    channel,
    otpHash: hashOtp(otp, otpContext(normalizedEmail, purpose)),
    expiresAt: new Date(now.getTime() + ttlMinutes * 60 * 1000),
    maxAttempts,
    lastSentAt: now,
    resendCount: latest ? latest.resendCount + 1 : 0,
    ip: String(ip || ""),
  });

  return { ok: true, otp, record, retryAfterSeconds: resendCooldownSeconds };
};

export const verifyOtp = async ({ email, purpose, otp }) => {
  const normalizedEmail = normalizeEmail(email);

  const record = await OTPVerification.findOne({
    email: normalizedEmail,
    purpose,
    consumedAt: null,
  }).sort({ createdAt: -1 });

  if (!record) return { ok: false, reason: "missing" };

  if (record.expiresAt <= new Date()) {
    return { ok: false, reason: "expired" };
  }

  if (record.attempts >= record.maxAttempts) {
    record.consumedAt = new Date();
    await record.save();
    return { ok: false, reason: "locked" };
  }

  const valid = verifyOtpHash(
    otp,
    record.otpHash,
    otpContext(normalizedEmail, purpose)
  );

  if (!valid) {
    record.attempts += 1;
    if (record.attempts >= record.maxAttempts) record.consumedAt = new Date();
    await record.save();

    return {
      ok: false,
      reason: "invalid",
      remainingAttempts: Math.max(0, record.maxAttempts - record.attempts),
    };
  }

  // Single use: a verified code can never be replayed.
  record.consumedAt = new Date();
  await record.save();

  return { ok: true, record };
};

export const invalidateOtps = ({ email, purpose }) =>
  OTPVerification.updateMany(
    { email: normalizeEmail(email), purpose, consumedAt: null },
    { $set: { consumedAt: new Date() } }
  );
