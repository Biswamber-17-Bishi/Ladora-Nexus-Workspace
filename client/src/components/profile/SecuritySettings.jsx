import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut, ShieldCheck, Smartphone, Clock3 } from "lucide-react";
import toast from "react-hot-toast";

import Input from "../ui/Input";
import Button from "../ui/Button";
import PasswordStrength from "../auth/PasswordStrength";
import { changePassword, signOutEverywhere } from "../../services/userService";
import { useAuth } from "../../context/auth";

const tips = [
  "Use a unique password you do not reuse on other sites.",
  "Prefer a password manager and a long passphrase.",
  "Never share your password or reset link with anyone.",
  "Changing your password signs out every other device automatically.",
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

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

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

      // The server invalidated the old token version; store the fresh one.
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
                form.confirmPassword &&
                form.newPassword !== form.confirmPassword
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

        {/* Sessions */}
        <div className="rounded-2xl border border-line bg-surface-1 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-400/10 text-rose-300">
                <Smartphone size={17} />
              </span>
              <div>
                <h3 className="text-base font-semibold text-ink">Active sessions</h3>
                <p className="text-xs text-muted">
                  Sign out every device if you suspect your account was accessed.
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="dangerGhost"
              plain
              size="sm"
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
          Passwords are hashed with bcrypt and never stored or shown in plain
          text. Sign-in attempts are rate-limited and logged to your activity
          history.
        </p>
      </aside>
    </div>
  );
}
