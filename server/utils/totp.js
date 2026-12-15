import crypto from "node:crypto";

/**
 * RFC 6238 TOTP (authenticator apps) built on node:crypto, so no extra
 * dependency is required. SHA-1 / 6 digits / 30 seconds, compatible with
 * Google Authenticator, Authy, 1Password, etc.
 */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const DEFAULT_STEP = 30;
const DEFAULT_DIGITS = 6;

export const base32Encode = (buffer) => {
  let bits = 0;
  let value = 0;
  let output = "";

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) output += ALPHABET[(value << (5 - bits)) & 31];

  return output;
};

export const base32Decode = (input) => {
  const clean = String(input || "")
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, "");

  let bits = 0;
  let value = 0;
  const output = [];

  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index === -1) continue;

    value = (value << 5) | index;
    bits += 5;

    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(output);
};

export const generateTotpSecret = (bytes = 20) =>
  base32Encode(crypto.randomBytes(bytes));

const counterFor = (time, step) => Math.floor(time / 1000 / step);

const hotp = (secret, counter, digits) => {
  const key = base32Decode(secret);
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));

  const digest = crypto.createHmac("sha1", key).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const code =
    (((digest[offset] & 0x7f) << 24) |
      digest[offset + 1] << 16 |
      digest[offset + 2] << 8 |
      digest[offset + 3]) %
    10 ** digits;

  return String(code).padStart(digits, "0");
};

export const totp = (
  secret,
  { time = Date.now(), step = DEFAULT_STEP, digits = DEFAULT_DIGITS } = {}
) => hotp(secret, counterFor(time, step), digits);

export const verifyTotp = (
  secret,
  token,
  { time = Date.now(), step = DEFAULT_STEP, digits = DEFAULT_DIGITS, window = 1 } = {}
) => {
  const code = String(token || "").replace(/\s/g, "");
  if (!new RegExp(`^\\d{${digits}}$`).test(code)) return false;

  const current = counterFor(time, step);
  const received = Buffer.from(code);

  for (let offset = -window; offset <= window; offset += 1) {
    const expected = Buffer.from(hotp(secret, current + offset, digits));
    if (
      expected.length === received.length &&
      crypto.timingSafeEqual(expected, received)
    ) {
      return true;
    }
  }

  return false;
};

export const totpUri = ({ secret, account, issuer = "Ladora Nexus" }) =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}` +
  `?secret=${secret}&issuer=${encodeURIComponent(issuer)}` +
  `&algorithm=SHA1&digits=${DEFAULT_DIGITS}&period=${DEFAULT_STEP}`;
