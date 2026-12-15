import crypto from "node:crypto";

/**
 * MFA recovery codes.
 *
 * Ten single-use codes are issued when two-factor authentication is enabled.
 * Only an HMAC hash is stored; each code is consumed on first use. A recovery
 * code is an alternative to the authenticator code, never a replacement for
 * the password.
 */

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const CODE_COUNT = 10;
const GROUPS = 3;
const GROUP_SIZE = 4;

const pepper = () =>
  process.env.OTP_PEPPER ||
  process.env.SECRET_ENCRYPTION_KEY ||
  process.env.JWT_SECRET ||
  "ladora-mfa";

export const normalizeRecoveryCode = (code) =>
  String(code || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

export const hashRecoveryCode = (code) =>
  crypto
    .createHmac("sha256", pepper())
    .update(normalizeRecoveryCode(code))
    .digest("hex");

const randomCode = () => {
  let raw = "";
  for (let i = 0; i < GROUPS * GROUP_SIZE; i += 1) {
    raw += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return raw.match(/.{1,4}/g).join("-");
};

export const generateRecoveryCodes = (count = CODE_COUNT) =>
  Array.from({ length: count }, randomCode);

export const hashRecoveryCodes = (codes) =>
  codes.map((code) => ({ hash: hashRecoveryCode(code), usedAt: null }));

/** Finds an unused stored code matching the input (timing-safe). */
export const matchingRecoveryCode = (stored = [], code) => {
  if (!code) return null;

  const candidate = Buffer.from(hashRecoveryCode(code), "hex");

  for (const entry of stored) {
    if (entry.usedAt) continue;

    const storedHash = Buffer.from(entry.hash || "", "hex");
    if (
      storedHash.length === candidate.length &&
      crypto.timingSafeEqual(storedHash, candidate)
    ) {
      return entry;
    }
  }

  return null;
};

export const remainingRecoveryCodes = (stored = []) =>
  stored.filter((entry) => !entry.usedAt).length;
