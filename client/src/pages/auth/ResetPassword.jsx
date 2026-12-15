import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, KeyRound, ArrowRight, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import { resetPassword } from "../../services/authService";
import { useAuth } from "../../context/auth";
import Logo from "../../components/ui/Logo";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import PasswordStrength from "../../components/auth/PasswordStrength";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const data = await resetPassword({ token, password, confirmPassword });
      toast.success("Password updated. Welcome back!");
      if (data.token) login(data.token, data.user);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Could not reset your password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 py-8">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-32 -top-24 h-[340px] w-[340px] rounded-full bg-accent/20 blur-[140px]" />
        <div className="absolute -bottom-32 -left-24 h-[320px] w-[320px] rounded-full bg-cyan/10 blur-[140px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative w-full max-w-[440px]"
      >
        <Card className="w-full p-6 sm:p-8">
          <Logo center />

          <h1 className="mt-7 text-center text-2xl font-semibold tracking-[-0.01em] text-ink">
            Set a new password
          </h1>
          <p className="mt-3 text-center text-sm leading-6 text-muted">
            Choose a strong password. Every other signed-in device will be
            signed out for your safety.
          </p>

          {!token ? (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-400/10 p-3.5 text-sm text-rose-100">
                <ShieldAlert size={18} className="mt-0.5 shrink-0" />
                <span>
                  This reset link is missing its token. Request a new link to
                  continue.
                </span>
              </div>
              <Link
                to="/forgot-password"
                className="flex items-center justify-center gap-2 text-sm font-medium text-cyan hover:text-ink"
              >
                <KeyRound size={15} /> Request a new link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                type="password"
                name="password"
                label="New password"
                placeholder="Enter a new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={Lock}
                autoComplete="new-password"
                required
              />
              <PasswordStrength password={password} />
              <Input
                type="password"
                name="confirmPassword"
                label="Confirm new password"
                placeholder="Repeat the new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                icon={Lock}
                autoComplete="new-password"
                error={
                  confirmPassword && password !== confirmPassword
                    ? "Passwords do not match."
                    : error
                }
                required
              />

              <Button
                type="submit"
                fullWidth
                loading={loading}
                rightIcon={<ArrowRight size={16} />}
              >
                Update password
              </Button>

              <Link
                to="/login"
                className="block text-center text-sm font-medium text-muted hover:text-ink"
              >
                Back to sign in
              </Link>
            </form>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
