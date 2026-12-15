import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";

// Configure the secrets used by the helpers under test (never real values).
process.env.SECRET_ENCRYPTION_KEY = "test-only-encryption-key-please-change";
process.env.OTP_PEPPER = "test-only-otp-pepper";

const { encryptSecret, decryptSecret } = await import("../utils/cryptoBox.js");
const { generateOtp, hashOtp, verifyOtpHash } = await import("../utils/otp.js");
const { base32Decode, base32Encode, totp, verifyTotp } = await import(
  "../utils/totp.js"
);
const { assertExpectedAmount, buildPlanRecords } = await import(
  "../services/subscription.service.js"
);
const { formatPrivacyCode, hashPrivacyCode, rawPrivacyCode } = await import(
  "../services/privacyCode.service.js"
);
const { parseRazorpayEvent, verifyRazorpayWebhook } = await import(
  "../services/paymentVerification.service.js"
);
const { buildReceiptDocument } = await import("../services/receipt.service.js");
const {
  generateRecoveryCodes,
  hashRecoveryCodes,
  matchingRecoveryCode,
  remainingRecoveryCodes,
} = await import("../services/mfa.service.js");

// ---------------------------------------------------------------- cryptoBox

test("cryptoBox: encrypts and decrypts a secret", () => {
  const payload = encryptSecret("LADDLO-SECRET-VALUE");

  assert.notEqual(payload, "LADDLO-SECRET-VALUE");
  assert.equal(decryptSecret(payload), "LADDLO-SECRET-VALUE");
});

test("cryptoBox: never produces the same ciphertext twice", () => {
  assert.notEqual(encryptSecret("same"), encryptSecret("same"));
});

test("cryptoBox: rejects tampered ciphertext", () => {
  const payload = encryptSecret("tamper-me");
  const parts = payload.split(".");
  const raw = Buffer.from(parts[3], "base64url");
  raw[0] ^= 0xff;
  parts[3] = raw.toString("base64url");

  assert.throws(() => decryptSecret(parts.join(".")));
});

// ---------------------------------------------------------------------- OTP

test("OTP: generates six-digit numeric codes", () => {
  for (let i = 0; i < 25; i += 1) {
    assert.match(generateOtp(), /^\d{6}$/);
  }
});

test("OTP: hash verifies only the matching code and context", () => {
  const hash = hashOtp("123456", "user@example.com:registration_email");

  assert.equal(
    verifyOtpHash("123456", hash, "user@example.com:registration_email"),
    true
  );
  assert.equal(
    verifyOtpHash("123456", hash, "other@example.com:registration_email"),
    false
  );
  assert.equal(
    verifyOtpHash("654321", hash, "user@example.com:registration_email"),
    false
  );
});

// ---------------------------------------------------------------------- TOTP

// RFC 6238 test vectors (SHA-1, secret "12345678901234567890").
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));

const RFC_VECTORS = [
  [59, "94287082"],
  [1111111109, "07081804"],
  [1111111111, "14050471"],
  [1234567890, "89005924"],
];

test("TOTP: matches the RFC 6238 vectors", () => {
  for (const [seconds, expected] of RFC_VECTORS) {
    assert.equal(
      totp(RFC_SECRET, { time: seconds * 1000, digits: 8 }),
      expected
    );
  }
});

test("TOTP: base32 round-trips", () => {
  const raw = Buffer.from("hello ladora");
  assert.deepEqual(base32Decode(base32Encode(raw)), raw);
});

test("TOTP: accepts the previous step, rejects distant codes", () => {
  const time = 1111111109000;
  const code = totp(RFC_SECRET, { time, digits: 8 });

  assert.equal(verifyTotp(RFC_SECRET, code, { time, digits: 8 }), true);
  assert.equal(
    verifyTotp(RFC_SECRET, code, { time: time + 30_000, digits: 8 }),
    true
  );
  assert.equal(
    verifyTotp(RFC_SECRET, code, { time: time + 90_000, digits: 8 }),
    false
  );
  assert.equal(verifyTotp(RFC_SECRET, "not-a-code", { time }), false);
});

// -------------------------------------------------------------- plan pricing

test("Plans: approved INR pricing is computed server-side", () => {
  const plans = buildPlanRecords("INR");
  const byMonths = Object.fromEntries(plans.map((p) => [p.months, p]));

  assert.equal(byMonths[1].finalAmountMinor, 30_000);
  assert.equal(byMonths[1].baseAmountMinor, 30_000);

  assert.equal(byMonths[3].baseAmountMinor, 90_000);
  assert.equal(byMonths[3].discountPct, 5);
  assert.equal(byMonths[3].finalAmountMinor, 85_500);

  assert.equal(byMonths[6].baseAmountMinor, 180_000);
  assert.equal(byMonths[6].discountPct, 10);
  assert.equal(byMonths[6].finalAmountMinor, 162_000);

  assert.equal(byMonths[12].baseAmountMinor, 360_000);
  assert.equal(byMonths[12].discountPct, 15);
  assert.equal(byMonths[12].finalAmountMinor, 306_000);
});

test("Plans: a forged client amount is rejected", () => {
  assert.equal(assertExpectedAmount(3, "INR", 85_500).ok, true);
  assert.equal(assertExpectedAmount(3, "INR", 1).ok, false);
  assert.equal(assertExpectedAmount(99, "INR", 30_000).ok, false);
});

// ------------------------------------------------------------- Privacy Code

test("Privacy Code: random, well formatted and case-insensitive hashed", () => {
  const raw = rawPrivacyCode();

  assert.match(raw, /^[A-HJ-NP-Z2-9]{12}$/);
  assert.notEqual(rawPrivacyCode(), rawPrivacyCode());

  const code = formatPrivacyCode(raw);
  assert.match(code, /^LN-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);

  assert.equal(hashPrivacyCode(code), hashPrivacyCode(code.toLowerCase()));
  assert.notEqual(
    hashPrivacyCode(code),
    hashPrivacyCode(formatPrivacyCode(rawPrivacyCode()))
  );
});

// ------------------------------------------------------------ Payment webhooks

test("Webhook: verifies the gateway signature and rejects forgeries", () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test_only";

  const body = Buffer.from(JSON.stringify({ event: "payment.captured" }));
  const good = crypto
    .createHmac("sha256", "whsec_test_only")
    .update(body)
    .digest("hex");

  assert.equal(verifyRazorpayWebhook({ rawBody: body, signature: good }).ok, true);
  assert.equal(
    verifyRazorpayWebhook({ rawBody: body, signature: "deadbeef" }).ok,
    false
  );
  assert.equal(
    verifyRazorpayWebhook({ rawBody: Buffer.from("{}"), signature: good }).ok,
    false
  );

  delete process.env.RAZORPAY_WEBHOOK_SECRET;
  assert.equal(
    verifyRazorpayWebhook({ rawBody: body, signature: good }).reason,
    "not_configured"
  );
});

test("Webhook: parses the gateway payment entity", () => {
  const payload = {
    event: "payment.captured",
    payload: {
      payment: {
        entity: { id: "pay_1", order_id: "order_1", amount: 30_000, currency: "INR" },
      },
    },
  };

  const parsed = parseRazorpayEvent(Buffer.from(JSON.stringify(payload)));

  assert.equal(parsed.event, "payment.captured");
  assert.equal(parsed.payment.order_id, "order_1");
  assert.equal(parsed.refund, null);
});

// --------------------------------------------------------- MFA recovery codes

test("MFA recovery codes: format, normalization and single use", () => {
  const codes = generateRecoveryCodes(3);

  assert.equal(codes.length, 3);
  for (const code of codes) {
    assert.match(code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  }
  assert.notEqual(codes[0], codes[1]);

  const stored = hashRecoveryCodes(codes);
  assert.equal(remainingRecoveryCodes(stored), 3);

  // Case and separators do not matter for a legitimate user.
  const match = matchingRecoveryCode(
    stored,
    codes[0].toLowerCase().replace(/-/g, " ")
  );
  assert.ok(match);

  match.usedAt = new Date();
  assert.equal(remainingRecoveryCodes(stored), 2);
  assert.equal(matchingRecoveryCode(stored, codes[0]), null);
  assert.equal(matchingRecoveryCode(stored, "AAAA-AAAA-AAAA"), null);
});

// -------------------------------------------------------------------- Receipts

test("Receipt: generates a valid non-empty PDF", async () => {
  const doc = buildReceiptDocument({
    payment: {
      receipt: "LX-TEST-1",
      amountMinor: 85_500,
      currency: "INR",
      status: "paid",
      method: "upi",
      provider: "razorpay",
      providerRef: "order_x",
      providerPaymentId: "pay_x",
      paidAt: new Date("2026-12-15T10:00:00Z"),
      createdAt: new Date("2026-12-15T10:00:00Z"),
      metadata: { listPriceMinor: 90_000, savingsMinor: 4_500 },
    },
    subscription: {
      intervalMonths: 3,
      currentPeriodStart: new Date("2026-12-15"),
      currentPeriodEnd: new Date("2027-03-15"),
    },
    user: { fullName: "Test User", email: "test@example.com" },
  });

  const chunks = [];
  await new Promise((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", resolve);
    doc.on("error", reject);
  });

  const pdf = Buffer.concat(chunks);

  assert.ok(pdf.length > 1000);
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
});
