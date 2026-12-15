import { useEffect, useState } from "react";
import { Copy, Fingerprint, KeyRound, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";

import Input from "../ui/Input";
import Button from "../ui/Button";
import { getPrivacyCode, regeneratePrivacyCode } from "../../services/userService";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

/**
 * Ladora Privacy Code: a support identifier, never an authentication factor.
 */
export default function PrivacyCodePanel() {
  const [data, setData] = useState({ privacyCode: "", last4: "", issuedAt: null });
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ password: "", mfaCode: "" });

  useEffect(() => {
    let alive = true;

    getPrivacyCode()
      .then((result) => {
        if (alive) setData(result);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.privacyCode);
      toast.success("Privacy Code copied.");
    } catch {
      toast.error("Could not copy the code.");
    }
  };

  const regenerate = async (event) => {
    event.preventDefault();
    setBusy(true);

    try {
      const result = await regeneratePrivacyCode(form);

      setData((prev) => ({
        ...prev,
        privacyCode: result.privacyCode,
        last4: result.privacyCode.slice(-4),
        issuedAt: new Date().toISOString(),
      }));
      setForm({ password: "", mfaCode: "" });
      setConfirming(false);
      toast.success(result.message);
    } catch (error) {
      toast.error(error.message || "Could not regenerate the code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-surface-1 p-5">
      <div className="flex items-start gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
          <Fingerprint size={17} />
        </span>
        <div>
          <h3 className="text-base font-semibold text-ink">Ladora Privacy Code</h3>
          <p className="text-xs text-muted">
            An extra identifier for support. It is never a login method.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="mt-4 text-xs text-faint">Loading…</p>
      ) : data.privacyCode ? (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-bg-deep/60 p-3">
            <code className="min-w-0 flex-1 break-all font-mono text-sm tracking-wider text-ink">
              {data.privacyCode}
            </code>
            <button
              type="button"
              onClick={copy}
              title="Copy Privacy Code"
              aria-label="Copy Privacy Code"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Copy size={14} />
            </button>
          </div>
          <p className="mt-1 text-[11px] text-faint">
            Ending in {data.last4} · Issued {formatDate(data.issuedAt)}
          </p>
        </>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-line p-4 text-center text-xs text-faint">
          No Privacy Code yet. Generate one below.
        </p>
      )}

      {confirming ? (
        <form onSubmit={regenerate} className="mt-4 space-y-3">
          <Input
            type="password"
            name="privacyPassword"
            label="Password"
            value={form.password}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, password: event.target.value }))
            }
            autoComplete="current-password"
            required
          />
          <Input
            type="text"
            name="privacyMfaCode"
            label="Authenticator code (if 2FA is on)"
            placeholder="123456"
            value={form.mfaCode}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                mfaCode: event.target.value.replace(/\D/g, "").slice(0, 6),
              }))
            }
            inputMode="numeric"
            autoComplete="one-time-code"
          />
          <div className="flex justify-end gap-2">
            <Button
              plain
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={busy}>
              Generate new code
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="flex max-w-sm items-start gap-1.5 text-[11px] leading-4 text-faint">
            <ShieldAlert size={12} className="mt-0.5 shrink-0" />
            Never share this code. It cannot sign you in, reset your password or
            change payments.
          </p>
          <Button
            plain
            size="sm"
            variant="secondary"
            onClick={() => setConfirming(true)}
            leftIcon={<KeyRound size={13} />}
          >
            {data.privacyCode ? "Regenerate" : "Generate my code"}
          </Button>
        </div>
      )}
    </div>
  );
}
