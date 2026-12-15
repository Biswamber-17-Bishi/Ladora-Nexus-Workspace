/**
 * SMS OTP delivery through MSG91 (HTTP API - no SDK needed).
 *
 * Credentials come from the environment only:
 *   MSG91_AUTH_KEY     API key
 *   MSG91_TEMPLATE_ID  DLT-approved OTP template id
 *
 * Phone numbers must be E.164 (e.g. +919876543210). The template must be
 * approved for OTP use, as required by Indian DLT rules.
 */

const API_URL = "https://control.msg91.com/api/v5/otp";

const authKey = () => String(process.env.MSG91_AUTH_KEY || "").trim();
const templateId = () => String(process.env.MSG91_TEMPLATE_ID || "").trim();

export const isSmsConfigured = () => Boolean(authKey() && templateId());

export const sendSmsOtp = async ({ phone, otp }) => {
  if (!isSmsConfigured()) return { sent: false, reason: "not_configured" };

  try {
    const url = new URL(API_URL);
    url.searchParams.set("template_id", templateId());
    url.searchParams.set("mobile", String(phone).replace(/[^\d+]/g, ""));
    url.searchParams.set("otp", String(otp));

    const response = await fetch(url, {
      method: "POST",
      headers: { authkey: authKey(), "Content-Type": "application/json" },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      return { sent: false, reason: `provider_error_${response.status}` };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "provider_unreachable" };
  }
};
