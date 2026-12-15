import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Clock3,
  Fingerprint,
  KeyRound,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";

import Input from "../ui/Input";
import Button from "../ui/Button";
import PasswordStrength from "../auth/PasswordStrength";
import PrivacyCodePanel from "./PrivacyCodePanel";
import {
  changePassword,
  disableMfa,
  enableMfa,
  getMfaStatus,
  getSessions,
  regenerateMfaRecoveryCodes,
  revokeOtherSessions,
  revokeSession,
  setupMfa,
  signOutEverywhere,
} from "../../services/userService";
import { useAuth } from "../../context/auth";

const tips = [
  "Use a unique password you do not reuse on other sites.",
  "Turn on two-factor authentication for an extra layer.",
  "Review your active devices and revoke anything unfamiliar.",
  "Never share your password, OTP or Privacy Code with anyone.",
];

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

export default function SecuritySettings() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Password
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Two-factor authentication
  const [mfa, setMfa] = useState({ enabled: false, loading: true, remaining: 0 });
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaCode, setMfaCode] = useState("");
  const [disableForm, setDisableForm] = useState({ password: "", code: "" });
  const [mfaBusy, setMfaBusy] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [recoveryForm, setRecoveryForm] = useState({ password: "", code: "" });
  const [showRecoveryForm, setShowRecoveryForm] = useState(false);

  // Devices
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    Promise.allSettled([getMfaStatus(), getSessions()]).then(([mfaResult, sessionResult]) => {
      if (!alive) return;

      setMfa({
        enabled:
          mfaResult.status === "fulfilled" ? Boolean(mfaResult.value.enabled) : false,
        loading: false,
        remaining:
          mfaResult.status === "fulfilled"
            ? mfaResult.value.recoveryCodesRemaining || 0
            : 0,
      });

      setSessions(
        sessionResult.status === "fulfilled" ? sessionResult.value.sessions || [] : []
      );
      setSessionsLoading(false);
    });

    return () => {
      alive = false;
    };
  }, []);

  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.newPassword !== form.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    setSaving(true);

    try {
      const data = await changePassword(form);

      if (data.token) localStorage.setItem("token", data.token);

      toast.success(data.message || "Password updated.");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error.message || "Could not change your password.");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOutEverywhere = async () => {
    if (
      !window.confirm(
        "Sign out of every device? You will need to sign in again here too."
      )
    ) {
      return;
    }

    setSigningOut(true);

    try {
      await signOutEverywhere();
      toast.success("Signed out of all devices.");
      logout();
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(error.message || "Could not sign out everywhere.");
      setSigningOut(false);
    }
  };

  // ----- MFA -----
  const startMfaSetup = async () => {
    setMfaBusy(true);
    try {
      setMfaSetup(await setupMfa());
    } catch (error) {
      toast.error(error.message || "Could not start two-factor setup.");
    } finally {
      setMfaBusy(false);
    }
  };

  const confirmMfa = async () => {
    setMfaBusy(true);
    try {
      const data = await enableMfa(mfaCode);
      toast.success(data.message);
      setMfa({
        enabled: true,
        loading: false,
        remaining: data.recoveryCodes?.length || 0,
      });
      setRecoveryCodes(data.recoveryCodes || []);
      setMfaSetup(null);
      setMfaCode("");
    } catch (error) {
      toast.error(error.message || "Could not enable two-factor authentication.");
    } finally {
      setMfaBusy(false);
    }
  };

  const turnOffMfa = async (event) => {
    event.preventDefault();
    setMfaBusy(true);
    try {
      const data = await disableMfa(disableForm);
      toast.success(data.message);
      setMfa({ enabled: false, loading: false, remaining: 0 });
      setRecoveryCodes(null);
      setDisableForm({ password: "", code: "" });
    } catch (error) {
      toast.error(error.message || "Could not disable two-factor authentication.");
    } finally {
      setMfaBusy(false);
    }
  };

  const regenerateRecoveryCodes = async (event) => {
    event.preventDefault();
    setMfaBusy(true);

    try {
      const data = await regenerateMfaRecoveryCodes(recoveryForm);
      toast.success(data.message);
      setRecoveryCodes(data.recoveryCodes || []);
      setMfa((prev) => ({
        ...prev,
        remaining: data.recoveryCodes?.length || 0,
      }));
      setRecoveryForm({ password: "", code: "" });
      setShowRecoveryForm(false);
    } catch (error) {
      toast.error(error.message || "Could not regenerate the recovery codes.");
    } finally {
      setMfaBusy(false);
    }
  };

  // ----- Devices -----
  const refreshSessions = async () => {
    const data = await getSessions();
    setSessions(data.sessions || []);
  };

  const handleRevoke = async (id) => {
    if (!window.confirm("Sign out this device?")) return;

    try {
      await revokeSession(id);
      toast.success("Device signed out.");
      await refreshSessions();
    } catch (error) {
      toast.error(error.message || "Could not sign out that device.");
    }
  };

  const handleRevokeOthers = async () => {
    if (!window.confirm("Sign out every other device?")) return;

    try {
      const data = await revokeOtherSessions();
      toast.success(data.message);
      await refreshSessions();
    } catch (error) {
      toast.error(error.message || "Could not sign out the other devices.");
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        {/* Change password */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-surface-1 p-5"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan/10 text-cyan">
              <KeyRound size={17} />
            </span>
            <div>
              <h3 className="text-base font-semibold text-ink">Change password</h3>
              <p className="text-xs text-muted">
                Use at least 8 characters with a letter and a number.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <Input
              type="password"
              name="currentPassword"
              label="Current password"
              value={form.currentPassword}
              onChange={set("currentPassword")}
              autoComplete="current-password"
              required
            />
            <Input
              type="password"
              name="newPassword"
              label="New password"
              value={form.newPassword}
              onChange={set("newPassword")}
              autoComplete="new-password"
              required
            />
            <PasswordStrength password={form.newPassword} />
            <Input
              type="password"
              name="confirmPassword"
              label="Confirm new password"
              value={form.confirmPassword}
              onChange={set("confirmPassword")}
              autoComplete="new-password"
              error={
                form.confirmPassword && form.newPassword !== form.confirmPassword
                  ? "Passwords do not match."
                  : ""
              }
              required
            />
          </div>

          <div className="mt-5 flex justify-end">
            <Button type="submit" loading={saving}>
              Update password
            </Button>
          </div>
        </form>

        {/* Two-factor authentication */}
        <div className="rounded-2xl border border-line bg-surface-1 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                <Fingerprint size={17} />
              </span>
              <div>
                <h3 className="text-base font-semibold text-ink">
                  Two-factor authentication
                </h3>
                <p className="text-xs text-muted">
                  Require a code from your authenticator app when signing in.
                </p>
              </div>
            </div>

            <span
              className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                mfa.enabled
                  ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                  : "border-line bg-surface-2 text-faint"
              }`}
            >
              {mfa.loading ? "Checking" : mfa.enabled ? "Enabled" : "Disabled"}
            </span>
          </div>

          {!mfa.loading && mfa.enabled && recoveryCodes && (
            <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-amber-100">
              <p className="text-xs font-semibold">Save these recovery codes</p>
              <p className="mt-1 text-[11px] leading-4">
                Each code works once if you lose your authenticator app. They
                are shown only now.
              </p>
              <ul className="mt-2 grid grid-cols-2 gap-1 font-mono text-[12px] text-ink">
                {recoveryCodes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div className="mt-2 flex justify-end gap-2">
                <Button
                  plain
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
                      toast.success("Recovery codes copied.");
                    } catch {
                      toast.error("Could not copy the codes.");
                    }
                  }}
                >
                  Copy
                </Button>
                <Button size="sm" onClick={() => setRecoveryCodes(null)}>
                  I saved them
                </Button>
              </div>
            </div>
          )}

          {!mfa.loading && mfa.enabled && !recoveryCodes && (
            <div className="mt-4 rounded-xl border border-line bg-surface-2/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted">
                  {mfa.remaining} recovery code{mfa.remaining === 1 ? "" : "s"} remaining
                </p>
                {!showRecoveryForm && (
                  <Button
                    plain
                    size="sm"
                    variant="secondary"
                    onClick={() => setShowRecoveryForm(true)}
                  >
                    Regenerate codes
                  </Button>
                )}
              </div>

              {showRecoveryForm && (
                <form onSubmit={regenerateRecoveryCodes} className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      type="password"
                      name="recoveryPassword"
                      label="Password"
                      value={recoveryForm.password}
                      onChange={(event) =>
                        setRecoveryForm((prev) => ({
                          ...prev,
                          password: event.target.value,
                        }))
                      }
                      autoComplete="current-password"
                      required
                    />
                    <Input
                      type="text"
                      name="recoveryCode"
                      label="Authenticator code"
                      placeholder="123456"
                      value={recoveryForm.code}
                      onChange={(event) =>
                        setRecoveryForm((prev) => ({
                          ...prev,
                          code: event.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      plain
                      variant="ghost"
                      size="sm"
                      type="button"
                      onClick={() => setShowRecoveryForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" loading={mfaBusy}>
                      Generate new codes
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          {!mfa.loading && mfa.enabled && (
            <form onSubmit={turnOffMfa} className="mt-5 space-y-3">
              <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-xs leading-5 text-emerald-100">
                Two-factor authentication is active. To turn it off, confirm
                your password and a current authenticator code.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="password"
                  name="disablePassword"
                  label="Password"
                  value={disableForm.password}
                  onChange={(event) =>
                    setDisableForm((prev) => ({
                      ...prev,
                      password: event.target.value,
                    }))
                  }
                  autoComplete="current-password"
                  required
                />
                <Input
                  type="text"
                  name="disableCode"
                  label="Authenticator code"
                  placeholder="123456"
                  value={disableForm.code}
                  onChange={(event) =>
                    setDisableForm((prev) => ({
                      ...prev,
                      code: event.target.value.replace(/\D/g, "").slice(0, 6),
                    }))
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="dangerGhost" plain loading={mfaBusy}>
                  Disable 2FA
                </Button>
              </div>
            </form>
          )}

          {!mfa.loading && !mfa.enabled && !mfaSetup && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs leading-5 text-muted">
                Adds a second step to every sign-in. Recommended.
              </p>
              <Button
                plain
                variant="secondary"
                size="sm"
                onClick={startMfaSetup}
                loading={mfaBusy}
                leftIcon={<ShieldCheck size={14} />}
              >
                Set up authenticator
              </Button>
            </div>
          )}

          {!mfa.enabled && mfaSetup && (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs leading-5 text-amber-100">
                <p className="font-semibold">
                  Add this secret to your authenticator app
                </p>
                <code className="mt-2 block break-all rounded-lg bg-black/30 px-3 py-2 font-mono text-[13px] tracking-wider text-ink">
                  {mfaSetup.secret}
                </code>
                <p className="mt-2 break-all text-[10px] text-amber-100/70">
                  {mfaSetup.otpauthUri}
                </p>
              </div>

              <Input
                type="text"
                name="mfaCode"
                label="6-digit code from the app"
                placeholder="123456"
                value={mfaCode}
                onChange={(event) =>
                  setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                inputMode="numeric"
                autoComplete="one-time-code"
              />

              <div className="flex justify-end gap-2">
                <Button
                  plain
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMfaSetup(null);
                    setMfaCode("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={confirmMfa}
                  loading={mfaBusy}
                  leftIcon={<Check size={14} />}
                >
                  Enable 2FA
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Ladora Privacy Code */}
        <PrivacyCodePanel />

        {/* Active devices */}
        <div className="rounded-2xl border border-line bg-surface-1 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan/10 text-cyan">
                <MonitorSmartphone size={17} />
              </span>
              <div>
                <h3 className="text-base font-semibold text-ink">Active devices</h3>
                <p className="text-xs text-muted">
                  Where your account is signed in right now.
                </p>
              </div>
            </div>

            <Button
              plain
              size="sm"
              variant="ghost"
              onClick={handleRevokeOthers}
              leftIcon={<LogOut size={13} />}
            >
              Sign out others
            </Button>
          </div>

          {sessionsLoading ? (
            <p className="mt-4 text-xs text-faint">Loading devices…</p>
          ) : sessions.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-line p-4 text-center text-xs text-faint">
              No tracked devices yet. Sign in again to register this device.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-1 p-3"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-cyan">
                    <MonitorSmartphone size={16} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                      {session.browser} on {session.os}
                      {session.current && (
                        <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          This device
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-muted">
                      {session.device} · Last active {formatDate(session.lastActiveAt)}
                      {session.ip ? ` · IP ${session.ip}` : ""}
                    </p>
                    {session.location && (
                      <p className="text-[11px] text-faint">{session.location}</p>
                    )}
                  </div>

                  {!session.current && (
                    <Button
                      plain
                      size="sm"
                      variant="dangerGhost"
                      onClick={() => handleRevoke(session.id)}
                      leftIcon={<Trash2 size={13} />}
                    >
                      Revoke
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Emergency sign-out */}
        <div className="rounded-2xl border border-line bg-surface-1 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-ink">
                Sign out of all devices
              </h3>
              <p className="text-xs text-muted">
                Invalidates every session, including this one.
              </p>
            </div>

            <Button
              plain
              size="sm"
              variant="dangerGhost"
              loading={signingOut}
              onClick={handleSignOutEverywhere}
              leftIcon={<LogOut size={14} />}
            >
              Sign out everywhere
            </Button>
          </div>

          <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2">
              <dt className="inline-flex items-center gap-1.5 text-faint">
                <Clock3 size={13} /> Last sign-in
              </dt>
              <dd className="text-muted">{formatDate(user?.lastLoginAt)}</dd>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2">
              <dt className="inline-flex items-center gap-1.5 text-faint">
                <KeyRound size={13} /> Password changed
              </dt>
              <dd className="text-muted">{formatDate(user?.passwordChangedAt)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Tips */}
      <aside className="h-fit rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
          <ShieldCheck size={17} /> How we keep you safe
        </div>
        <ul className="mt-3 space-y-2.5 text-xs leading-5 text-muted">
          {tips.map((tip) => (
            <li key={tip} className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-300" />
              {tip}
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-emerald-400/15 pt-3 text-[11px] leading-4 text-faint">
          Passwords are hashed with bcrypt, OTPs are hashed, and 2FA secrets are
          encrypted. Sign-in attempts are rate-limited and recorded in your
          activity history.
        </p>
      </aside>
    </div>
  );
}
