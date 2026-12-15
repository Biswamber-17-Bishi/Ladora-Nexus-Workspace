import jwt from "jsonwebtoken";

/**
 * Sign a JWT for a user.
 *
 * `ver` mirrors User.tokenVersion. The auth middleware rejects tokens whose
 * version no longer matches, so a password change (or "sign out everywhere")
 * instantly invalidates every previously issued token.
 *
 * `sid` (optional) links the token to a UserSession so a single device can be
 * revoked without invalidating the others. Tokens without it (issued before
 * this feature) keep working until they expire.
 */
const generateToken = (userId, tokenVersion = 0, sessionId = "") => {
  const payload = { id: userId, ver: Number(tokenVersion) || 0 };
  if (sessionId) payload.sid = String(sessionId);

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

/**
 * Short-lived token proving the password step already succeeded, used only to
 * complete a risk-based OTP challenge. It cannot authenticate a request.
 */
// A separate derived secret guarantees a risk token can never pass the normal
// auth middleware as a session token.
export const riskTokenSecret = () => `${process.env.JWT_SECRET}.risk`;

export const generateRiskToken = (userId, tokenVersion = 0) =>
  jwt.sign(
    { id: userId, ver: Number(tokenVersion) || 0, purpose: "login_risk" },
    riskTokenSecret(),
    { expiresIn: "10m" }
  );

export default generateToken;
