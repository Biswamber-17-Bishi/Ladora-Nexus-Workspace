import crypto from "node:crypto";

/**
 * OTP generation and hashing.
 *
 * - Codes come from crypto.randomInt (never Math.random).
 * - Only an HMAC-SHA256 hash is stored; the plain code exists in memory just
 *   long enough to be handed to the delivery provider.
 * - The hash is bound to the account + purpose, so a code issued for one
 *   context cannot be replayed in another.
 * - OTP values must never be logged or returned in API responses.
 */

export const OTP_LENGTH = 6;

const pepper = () =>
  process.env.OTP_PEPPER ||
  process.env.SECRET_ENCRYPTION_KEY ||
  process.env.JWT_SECRET ||
  "ladora-otp";

export const generateOtp = () =>
  String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

export const normalizeOtpContext = (context) => String(context || "").trim().toLowerCase();

export const hashOtp = (otp, context = "") =>
  crypto
    .createHmac("sha256", pepper())
    .update(`${normalizeOtpContext(context)}:${String(otp)}`)
    .digest("hex");

export const verifyOtpHash = (otp, storedHash, context = "") => {
  const expected = Buffer.from(hashOtp(otp, context), "hex");
  const received = Buffer.from(String(storedHash || ""), "hex");

  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
};
