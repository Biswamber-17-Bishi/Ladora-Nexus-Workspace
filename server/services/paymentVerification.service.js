import crypto from "node:crypto";

/**
 * Gateway webhook verification.
 *
 * The signature is an HMAC-SHA256 of the RAW request body with the webhook
 * secret, so the body must reach this code unparsed (see app.js). A webhook is
 * never trusted before this check passes.
 */

export const razorpayWebhookSignature = (rawBody, secret) =>
  crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

export const verifyRazorpayWebhook = ({
  rawBody,
  signature,
  secret = process.env.RAZORPAY_WEBHOOK_SECRET,
}) => {
  if (!secret) return { ok: false, reason: "not_configured" };

  const expected = Buffer.from(razorpayWebhookSignature(rawBody, secret));
  const received = Buffer.from(String(signature || ""));

  const ok =
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received);

  return ok ? { ok: true } : { ok: false, reason: "invalid_signature" };
};

export const parseRazorpayEvent = (rawBody) => {
  const payload = JSON.parse(rawBody.toString("utf8"));

  return {
    event: String(payload?.event || "unknown"),
    payment: payload?.payload?.payment?.entity || null,
    order: payload?.payload?.order?.entity || null,
    refund: payload?.payload?.refund?.entity || null,
  };
};
