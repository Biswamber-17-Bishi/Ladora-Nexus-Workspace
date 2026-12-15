import fs from "node:fs/promises";

import { isEmailConfigured, sendOtpEmail } from "./email.service.js";
import { isSmsConfigured, sendSmsOtp } from "./sms.service.js";

/**
 * Chooses how an OTP reaches the user.
 *
 * - Email → Resend when configured.
 * - SMS   → MSG91 when configured.
 * - Development fallback → ONLY when NODE_ENV !== "production" AND the
 *   operator explicitly sets OTP_DEV_FILE. The code is appended to that
 *   local file; it is never logged and never returned by the API.
 */

export const deliveryStatus = () => ({
  email: isEmailConfigured(),
  sms: isSmsConfigured(),
  devFile: Boolean(process.env.OTP_DEV_FILE) && process.env.NODE_ENV !== "production",
});

export const deliverOtp = async ({
  channel,
  email,
  phone,
  otp,
  purpose,
  expiresInMinutes = 10,
}) => {
  if (channel === "email" && isEmailConfigured()) {
    return sendOtpEmail({ to: email, otp, purpose, expiresInMinutes });
  }

  if (channel === "sms" && isSmsConfigured()) {
    return sendSmsOtp({ phone, otp });
  }

  const devFile = String(process.env.OTP_DEV_FILE || "").trim();
  if (devFile && process.env.NODE_ENV !== "production") {
    await fs.appendFile(
      devFile,
      `${new Date().toISOString()}  ${purpose}  ${channel}  ${email || phone}  ${otp}\n`,
      { mode: 0o600 }
    );
    return { sent: true, devFallback: true };
  }

  return { sent: false, reason: "not_configured" };
};
