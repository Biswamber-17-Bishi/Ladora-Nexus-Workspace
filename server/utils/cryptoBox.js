import crypto from "node:crypto";

/**
 * Small envelope-encryption helper for account secrets that must be
 * recoverable later (TOTP secrets, the Ladora Privacy Code).
 *
 * AES-256-GCM with a random 12-byte IV per value. The key is derived from
 * SECRET_ENCRYPTION_KEY (recommended) or, as a fallback, JWT_SECRET.
 *
 * Passwords and OTPs must NOT use this: they are one-way hashed instead.
 */

const VERSION = "v1";
const KEY_SALT = "ladora-nexus-secret-box";
let cachedKey = null;

const getKey = () => {
  if (cachedKey) return cachedKey;

  const secret =
    process.env.SECRET_ENCRYPTION_KEY || process.env.JWT_SECRET;

  if (!secret) {
    throw new Error(
      "SECRET_ENCRYPTION_KEY (or JWT_SECRET) must be set to encrypt account secrets."
    );
  }

  cachedKey = crypto.scryptSync(secret, KEY_SALT, 32);
  return cachedKey;
};

export const encryptSecret = (plaintext) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);

  const encrypted = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
};

export const decryptSecret = (payload) => {
  const [version, iv, tag, data] = String(payload || "").split(".");

  if (version !== VERSION || !iv || !tag || !data) {
    throw new Error("Stored secret is malformed.");
  }

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(iv, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tag, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
};
