import crypto from "node:crypto";

import UserSession from "../models/UserSession.js";

/**
 * Device/session registry.
 *
 * Sessions are recorded here; revoking one takes effect as soon as the auth
 * middleware checks it. Device/browser details are parsed from the
 * User-Agent string. Location is stored ONLY when a reliable source supplies
 * it - it is never guessed from an IP address.
 */

export const DEFAULT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const parseUserAgent = (userAgent = "") => {
  const ua = String(userAgent || "");

  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Firefox\//.test(ua)
          ? "Firefox"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Unknown browser";

  const os = /Windows/.test(ua)
    ? "Windows"
    : /Mac OS X|Macintosh/.test(ua)
      ? "macOS"
      : /Android/.test(ua)
        ? "Android"
        : /iPhone|iPad|iPod/.test(ua)
          ? "iOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Unknown OS";

  const device = /iPad|Tablet/.test(ua)
    ? "Tablet"
    : /Mobile|Android|iPhone/.test(ua)
      ? "Mobile"
      : "Desktop";

  return { browser, os, device };
};

export const createSession = async ({
  userId,
  tokenVersion = 0,
  req,
  ttlMs = DEFAULT_SESSION_TTL_MS,
  location = "",
}) => {
  const userAgent = req?.headers?.["user-agent"] || "";
  const { browser, os, device } = parseUserAgent(userAgent);
  const expiresAt = new Date(Date.now() + ttlMs);

  const session = await UserSession.create({
    user: userId,
    sessionId: crypto.randomBytes(24).toString("hex"),
    tokenVersion: Number(tokenVersion) || 0,
    device,
    browser,
    os,
    ip: req?.ip || "",
    // Only a caller that actually has reliable location data may set this.
    location: String(location || ""),
    lastActiveAt: new Date(),
    expiresAt,
  });

  return session;
};

export const touchSession = (sessionId) =>
  UserSession.updateOne(
    { sessionId, status: "active" },
    { $set: { lastActiveAt: new Date() } }
  );

export const getSession = (sessionId) =>
  UserSession.findOne({ sessionId, status: "active" });

export const listSessions = async (userId, { currentSessionId = "" } = {}) => {
  const sessions = await UserSession.find({
    user: userId,
    status: "active",
    expiresAt: { $gt: new Date() },
  })
    .sort({ lastActiveAt: -1 })
    .lean();

  return sessions.map((session) => ({
    ...session,
    current: currentSessionId ? session.sessionId === currentSessionId : false,
  }));
};

export const revokeSession = async ({
  userId,
  sessionId,
  reason = "Revoked by the account owner",
}) => {
  // The user field in the filter enforces ownership.
  const result = await UserSession.updateOne(
    { user: userId, sessionId, status: "active" },
    { $set: { status: "revoked", revokedAt: new Date(), revokedReason: reason } }
  );

  return result.modifiedCount > 0;
};

export const revokeAllSessions = async ({
  userId,
  exceptSessionId = "",
  reason = "Signed out of all devices",
}) => {
  const filter = { user: userId, status: "active" };
  if (exceptSessionId) filter.sessionId = { $ne: exceptSessionId };

  const result = await UserSession.updateMany(filter, {
    $set: { status: "revoked", revokedAt: new Date(), revokedReason: reason },
  });

  return result.modifiedCount;
};

export const expireEndedSessions = () =>
  UserSession.updateMany(
    { status: "active", expiresAt: { $lte: new Date() } },
    { $set: { status: "expired" } }
  );
