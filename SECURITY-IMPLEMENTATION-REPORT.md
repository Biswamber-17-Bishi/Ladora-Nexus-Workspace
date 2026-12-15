# Ladora Nexus — Security Implementation Report

Last updated: 2026-12-15

## 1. Scope and preservation

This work **adds** subscription, account security and audit features to the
existing Ladora Nexus application. No module was removed, renamed, merged or
redesigned, and no existing API contract was changed.

The pre-existing authentication system (JWT + bcrypt + lockout + rate limits +
token versioning) was audited first and kept. New behaviour is layered on top
with backward-compatible defaults.

## 2. Existing foundation (kept)

- JWT bearer authentication, 7-day expiry, signed with `JWT_SECRET`.
- bcrypt password hashing (12 rounds).
- Login lockout after 5 failed attempts (15 minutes).
- In-memory sliding-window rate limiting on auth routes.
- `tokenVersion` invalidation on password change / sign-out-everywhere.
- Generic authentication error messages.
- Password reset with hashed, expiring tokens.

## 3. What was added

### 3.1 Password policy
Minimum 8 characters, at least one letter and one number, no email local-part,
maximum length 128. Enforced on registration, reset and change.

### 3.2 OTP-verified registration
- `POST /api/auth/otp/register/request|resend|verify|verify-phone`.
- 6-digit codes from `crypto.randomInt`.
- Only an HMAC-SHA256 hash (bound to the account + purpose) is stored.
- 10-minute expiry, 5 attempts, 60-second resend cooldown, per-route rate
  limits, single use, TTL cleanup.
- New accounts stay `pending_email` / `pending_phone` and cannot sign in until
  verified.
- Responses do not reveal whether an account exists.
- Email through Resend, SMS through MSG91 (both optional and configurable).

### 3.3 Ladora Privacy Code
- Format `LN-XXXX-XXXX-XXXX` from `crypto.randomInt` (no sequential values).
- Uniqueness enforced by a sparse unique index on an HMAC hash.
- Stored encrypted (AES-256-GCM) plus hash and last 4 characters.
- Visible only to the authenticated owner; regeneration requires the password
  and, when enabled, an authenticator code.
- **It is never an auth factor**: no login, password reset, payment or recovery
  path accepts it.

### 3.4 Multi-factor authentication
- TOTP (RFC 6238) implemented with `node:crypto`; compatible with standard
  authenticator apps.
- Setup → confirm with a code → enable. Disabling requires password + code.
- The TOTP secret is encrypted at rest and never returned after setup.
- Login returns `mfaRequired` without a token when the code is missing/invalid.
- **Recovery codes**: ten single-use codes are issued when MFA is enabled
  (HMAC-hashed, shown once). A code can replace the authenticator code at
  sign-in, is consumed on use and can be regenerated with password + code.

### 3.5 Sessions and devices
- `UserSession` record per sign-in (device, browser, OS, IP, last active,
  expiry, revocation).
- New tokens carry a session id; revoking a session invalidates that token
  immediately. Legacy tokens without a session id keep working.
- Users can list devices, revoke one, or revoke all others. "Sign out of all
  devices" also bumps `tokenVersion`.

### 3.6 Audit logging
- Backend-recorded for auth, profile, security, session and billing events.
- Owner-scoped and paginated (`GET /api/users/audit-log`); a user can only
  read their own entries.
- Ordinary users cannot create, edit or delete audit entries.
- Sensitive values (passwords, OTPs, MFA secrets, gateway secrets) are never
  written to the log.
- **Tamper-evident hash chain**: each entry hashes the previous entry's hash
  plus its own fields (per-user chain). `verifyAuditChain()` recomputes it and
  is exposed to admins at
  `GET /api/admin/users/:userId/audit-integrity`. Editing or removing an entry
  breaks the chain and is reported.
- **Retention**: entries expire through a TTL index after
  `AUDIT_RETENTION_DAYS` (default 365).

### 3.10 Risk-based OTP
- A sign-in from a new device/network (different IP or a different
  User-Agent hash) requires an emailed OTP when delivery is available.
- The short-lived risk token is signed with a **separate derived secret**, so
  it can never be used as a session token.
- Controlled by `RISK_OTP_ENABLED` (default on) and disabled automatically
  when no email delivery is configured.

### 3.7 Payment security
Documented in `PAYMENT-SYSTEM-DOCUMENTATION.md`: server-side pricing,
signature-verified webhooks on the raw body, unique-event idempotency,
amount/currency matching against the stored payment, no card data stored,
owner-only receipts, admin-only audited refunds.

### 3.8 Admin security
Admin endpoints (`/api/admin/*`) require a valid session **and**
`role === "admin"`, and are audited. The admin UI is only linked for admins.

### 3.9 Entitlement enforcement
- `requireEntitlement` is applied to the 9 module API mounts.
- It is a **no-op unless `SUBSCRIPTION_ENFORCEMENT=on`**.
- When enabled, an active unexpired subscription is required; admins are
  exempt; unauthenticated requests still receive the normal 401.

## 4. Backward compatibility

- New database fields are optional with defaults (`registrationStatus`
  defaults to `active`, MFA off, no privacy code).
- Existing tokens remain valid (the session check applies only to tokens that
  contain a session id).
- Existing users are not forced through OTP or MFA.
- Module APIs are untouched until enforcement is enabled.
- All schema additions can be rolled back without data loss.

## 5. Secrets handling

Secrets are read only from the environment: `JWT_SECRET`,
`SECRET_ENCRYPTION_KEY`, `OTP_PEPPER`, `RESEND_API_KEY`, `MSG91_AUTH_KEY`,
`MSG91_TEMPLATE_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
`RAZORPAY_WEBHOOK_SECRET`. No secret value appears in source, logs, API
responses or this report. `.env` is git-ignored and was not modified.

## 6. Not implemented (honest gaps)

- **Phone OTP** requires a configured SMS provider.
- **Precise device location** is not guessed from IP; the field stays empty
  unless a reliable source supplies it.
- Real gateway/email/SMS delivery is untested without provider credentials.
