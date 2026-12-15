import AuditLog from "../models/AuditLog.js";

/**
 * Append an entry to the user's audit trail.
 *
 * Never pass secrets (passwords, tokens, card numbers) in `metadata`.
 * Logging must never break the request that triggered it, so failures are
 * swallowed after being reported.
 */
export const recordAudit = async ({
  userId,
  action,
  category = "auth",
  description = "",
  req,
  metadata = {},
}) => {
  if (!userId) return null;

  try {
    return await AuditLog.create({
      user: userId,
      action,
      category,
      description,
      ip: req?.ip || "",
      userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 300),
      metadata,
    });
  } catch (error) {
    console.error("Audit log failed:", error.message);
    return null;
  }
};
