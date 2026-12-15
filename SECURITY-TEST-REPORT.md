# Ladora Nexus — Security Test Report

Date: 2026-12-15
Environment: Node.js 26, MongoDB (local dev), `node:test`, curl, headless Chrome.
No real gateway, email or SMS credentials were available; those paths were
tested with the documented local fallbacks. OTP values were never printed.

## 1. Automated unit tests

Command: `cd server && node --test tests/`

Result: **15 tests, 15 passed, 0 failed.**

| Area | Covered |
|---|---|
| Encryption | round-trip, unique ciphertext per call, tampered payload rejected |
| OTP | 6-digit numeric codes, hash verifies only the matching code + context |
| TOTP | official RFC 6238 vectors, base32 round-trip, time-window acceptance/rejection |
| Privacy Code | random charset, `LN-XXXX-XXXX-XXXX` format, case-insensitive hash |
| Pricing | ₹300 / ₹855 / ₹1,620 / ₹3,060 computed server-side |
| Forged amount | a client-supplied amount that differs from the catalog price is rejected |
| Webhooks | valid signature accepted, forged signature rejected, missing secret rejected |
| Webhook parsing | payment entity extraction |
| Receipts | generated PDF is non-empty and starts with `%PDF-` |
| MFA recovery | code format, case/separator normalization, single use, remaining count |

## 2. Integration and security scenarios

Each scenario ran against a real server + database with temporary test
accounts. All temporary records were deleted afterwards.

| # | Scenario | Expected | Actual |
|---:|---|---|---|
| 1 | Request registration OTP | Generic success | Pass (200) |
| 2 | Verify with a wrong OTP | Rejected | Pass (400) |
| 3 | Verify with the correct OTP | Account active + Privacy Code | Pass |
| 4 | Sign in after activation | Success | Pass |
| 5 | Register an existing active email again | Generic message, no enumeration | Pass |
| 6 | 5 wrong OTP attempts, then the correct one | Still rejected (locked) | Pass |
| 7 | MFA setup | Secret + `otpauth://` URI | Pass |
| 8 | Enable MFA with a wrong code | Rejected | Pass |
| 9 | Enable MFA with the right code | Enabled | Pass |
| 10 | Login without the MFA code | `mfaRequired`, no token | Pass |
| 11 | Login with the MFA code | Success | Pass |
| 12 | List sessions | Current device listed | Pass |
| 13 | Revoke the session, reuse the token | 401 | Pass |
| 14 | Password reset, reuse the old token | 401 | Pass (earlier run) |
| 15 | Webhook with a forged signature | 401 | Pass |
| 16 | Webhook with a valid signature | Processed | Pass |
| 17 | Replay the same webhook | `duplicate: true`, no double processing | Pass |
| 18 | Webhook activation side effects | Payment paid, subscription active, 1 stored event | Pass |
| 19 | Entitlement on, no subscription | 402 `SUBSCRIPTION_REQUIRED` | Pass |
| 20 | Entitlement on, after subscription | 200 | Pass |
| 21 | Anonymous module request | 401 (module auth unchanged) | Pass |
| 22 | Privacy Code read before creation | Empty | Pass |
| 23 | Regenerate with a wrong password | Rejected | Pass |
| 24 | Regenerate with the right password | New code, readable back | Pass |
| 25 | Admin overview/users/subscriptions/payments/security | 200 for an admin | Pass |
| 26 | Admin API as a normal user | 403 | Pass |
| 27 | Admin API anonymously | 401 | Pass |
| 28 | User A requests User B's receipt | 404 (no leak) | Pass |
| 29 | User A's payment history | 0 records | Pass |
| 30 | User A's session list | Only A's devices | Pass |
| 31 | Sign-in from a new device/network | Email OTP required | Pass |
| 32 | Risk token used as a bearer token | 401 (cannot authenticate) | Pass |
| 33 | Risk OTP challenge with a wrong code | 400 | Pass |
| 34 | Risk OTP challenge with the right code | 200 + session token | Pass |
| 35 | Audit hash chain after several events | Valid, 3 entries | Pass |
| 36 | Audit entry edited directly in the database | Chain reports `hash_mismatch` | Pass |
| 37 | Enable MFA | 10 recovery codes issued once | Pass |
| 38 | Sign in with a recovery code | Success + session token | Pass |
| 39 | Remaining recovery codes afterwards | 9 | Pass |
| 40 | Reuse the same recovery code | Rejected (`mfaRequired`) | Pass |

## 3. Regression checks (9 modules)

| Check | Result |
|---|---|
| Module API mounts (chat, pdf, translator, email, voice, image, resume, resume templates, laddlo, laddlo guide) | All respond (401/400/200) — **none return 404** |
| Frontend production build (`npm run build`) | Pass |
| ESLint | Pass |
| Server health (`GET /`) | 200 |

The 9 module pages remain registered in the router; no module code was modified.

## 4. Test data

All temporary users, subscriptions, payments, sessions and audit entries were
removed after each test (verified per run).

## 5. Not tested / unresolved risks

- **Real Razorpay payments** (no sandbox/live keys): order creation and
  signature verification are implemented and unit-tested, but a real checkout
  was not completed.
- **Real email/SMS delivery** (no Resend/MSG91 credentials): OTP delivery was
  tested with the documented development file fallback.
- **AI module business logic**: the Gemini-backed flows were not exercised;
  only their route wiring was checked.
- **Browser UI flows**: the client builds, but end-to-end clicks in a browser
  were not automated for every page.
- **Phone OTP**: depends on a configured SMS provider.
- **Audit chain concurrency**: simultaneous events for one user could fork the
  chain; verification would then report a mismatch, but no lock prevents it.
- Entries created before hash chaining existed are not part of the chain.
