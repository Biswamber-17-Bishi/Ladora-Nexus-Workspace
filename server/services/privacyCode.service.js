import crypto from "node:crypto";

import User from "../models/User.js";
import { decryptSecret, encryptSecret } from "../utils/cryptoBox.js";

/**
 * Ladora Privacy Code.
 *
 * A random, human-readable support code (e.g. LN-7K2Q-9XMB-4TRD):
 * - generated with crypto.randomInt (never sequential or predictable),
 * - unique across users (HMAC hash with a sparse unique index),
 * - stored encrypted at rest plus a hash and the last 4 characters,
 * - never used for authentication: it cannot replace a password, OTP,
 *   MFA or a session.
 */

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const GROUPS = 3;
const GROUP_SIZE = 4;

const pepper = () =>
  process.env.OTP_PEPPER ||
  process.env.SECRET_ENCRYPTION_KEY ||
  process.env.JWT_SECRET ||
  "ladora-privacy-code";

export const rawPrivacyCode = () => {
  let raw = "";
  for (let i = 0; i < GROUPS * GROUP_SIZE; i += 1) {
    raw += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return raw;
};

export const formatPrivacyCode = (raw) =>
  `LN-${String(raw).match(/.{1,4}/g)?.join("-") || raw}`;

export const hashPrivacyCode = (code) =>
  crypto
    .createHmac("sha256", pepper())
    .update(String(code).trim().toUpperCase())
    .digest("hex");

/**
 * Generates a unique code and stores it on the (unsaved) user document.
 * The caller is responsible for `user.save()`.
 */
export const assignPrivacyCode = async (user, { attempts = 5 } = {}) => {
  for (let i = 0; i < attempts; i += 1) {
    const code = formatPrivacyCode(rawPrivacyCode());
    const hash = hashPrivacyCode(code);

    // eslint-disable-next-line no-await-in-loop -- uniqueness must be checked per candidate
    if (await User.exists({ privacyCodeHash: hash })) continue;

    user.privacyCodeHash = hash;
    user.privacyCodeEncrypted = encryptSecret(code);
    user.privacyCodeLast4 = code.slice(-4);
    user.privacyCodeIssuedAt = new Date();

    return code;
  }

  throw new Error("Could not generate a unique Privacy Code.");
};

/** Only an authenticated owner may read their own code. */
export const readPrivacyCode = (user) =>
  user?.privacyCodeEncrypted ? decryptSecret(user.privacyCodeEncrypted) : "";
