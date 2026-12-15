/**
 * Transactional email delivery through Resend (HTTP API - no SDK needed).
 *
 * Credentials come from the environment only:
 *   RESEND_API_KEY   API key
 *   EMAIL_FROM       verified sender, e.g. "Ladora Nexus <no-reply@yourdomain>"
 */

const API_URL = "https://api.resend.com/emails";

const apiKey = () => String(process.env.RESEND_API_KEY || "").trim();
const from = () =>
  String(process.env.EMAIL_FROM || "Ladora Nexus <onboarding@resend.dev>").trim();

export const isEmailConfigured = () => Boolean(apiKey());

const otpTemplate = ({ otp, purpose, expiresInMinutes }) => {
  const label =
    purpose === "password_reset"
      ? "password reset"
      : purpose === "login_risk"
        ? "sign-in"
        : "account verification";

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;background:#0b1020;padding:32px;color:#f9fafb">
    <div style="max-width:480px;margin:0 auto;background:#111827;border:1px solid #273244;border-radius:16px;padding:32px">
      <p style="margin:0;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#22d3ee">Ladora Nexus</p>
      <h1 style="margin:12px 0 8px;font-size:22px;color:#f9fafb">Your ${label} code</h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#9ca3af">
        Use the code below to continue. It expires in ${expiresInMinutes} minutes and can be used once.
      </p>
      <div style="font-size:34px;font-weight:700;letter-spacing:10px;text-align:center;color:#fff;background:#070b17;border:1px solid #273244;border-radius:12px;padding:18px">${otp}</div>
      <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#7d8794">
        If you did not request this, you can ignore this email. Never share this code with anyone.
      </p>
    </div>
  </div>`;

  const text = `Your Ladora Nexus ${label} code is ${otp}. It expires in ${expiresInMinutes} minutes. If you did not request it, ignore this email.`;

  return { subject: `Your Ladora Nexus ${label} code`, html, text };
};

export const sendSecurityNoticeEmail = async ({
  to,
  title,
  message,
  meta = {},
}) => {
  if (!isEmailConfigured()) return { sent: false, reason: "not_configured" };

  const rows = Object.entries(meta)
    .map(
      ([key, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#7d8794">${key}</td><td style="color:#f9fafb">${String(value)}</td></tr>`
    )
    .join("");

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;background:#0b1020;padding:32px;color:#f9fafb">
    <div style="max-width:480px;margin:0 auto;background:#111827;border:1px solid #273244;border-radius:16px;padding:32px">
      <p style="margin:0;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#22d3ee">Ladora Nexus</p>
      <h1 style="margin:12px 0 8px;font-size:20px;color:#f9fafb">${title}</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#9ca3af">${message}</p>
      <table style="font-size:13px">${rows}</table>
    </div>
  </div>`;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: from(),
        to: [to],
        subject: title,
        html,
        text: `${title}\n\n${message}\n\n${Object.entries(meta)
          .map(([k, v]) => `${k}: ${v}`)
          .join("\n")}`,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    return response.ok
      ? { sent: true }
      : { sent: false, reason: `provider_error_${response.status}` };
  } catch {
    return { sent: false, reason: "provider_unreachable" };
  }
};

export const sendOtpEmail = async ({
  to,
  otp,
  purpose = "registration_email",
  expiresInMinutes = 10,
}) => {
  if (!isEmailConfigured()) return { sent: false, reason: "not_configured" };

  const { subject, html, text } = otpTemplate({ otp, purpose, expiresInMinutes });

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: from(), to: [to], subject, html, text }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      return { sent: false, reason: `provider_error_${response.status}` };
    }

    const data = await response.json();
    return { sent: true, id: data?.id || "" };
  } catch {
    return { sent: false, reason: "provider_unreachable" };
  }
};
