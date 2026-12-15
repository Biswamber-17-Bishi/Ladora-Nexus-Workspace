import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, Send, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";

import { forgotPassword } from "../../services/authService";
import Logo from "../../components/ui/Logo";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await forgotPassword(email);
      setMessage(data.message);
      setDevResetUrl(data.devResetUrl || "");
      setSent(true);
    } catch (err) {
      setError(err.message || "Could not send the reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 py-8">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-32 -top-24 h-[320px] w-[320px] rounded-full bg-accent/20 blur-[140px]" />
        <div className="absolute -bottom-32 -right-24 h-[360px] w-[360px] rounded-full bg-cyan/10 blur-[140px]" />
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
            Forgot password?
          </h1>
          <p className="mt-3 text-center text-sm leading-6 text-muted">
            Enter the email you signed up with and we&apos;ll send a secure reset
            link. It expires in 30 minutes.
          </p>

          {sent ? (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-3.5 text-sm text-emerald-100">
                <ShieldCheck size={18} className="mt-0.5 shrink-0" />
                <span>{message}</span>
              </div>

              {devResetUrl && (
                <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-3.5 text-xs leading-5 text-amber-100">
                  <p className="font-semibold">Development mode</p>
                  <p className="mt-1">
                    No email provider is connected, so open the reset link
                    directly:
                  </p>
                  <Link
                    to={devResetUrl.replace(/^https?:\/\/[^/]+/, "")}
                    className="mt-1 inline-block break-all font-medium underline underline-offset-2"
                  >
                    Open reset link
                  </Link>
                </div>
              )}

              <Link
                to="/login"
                className="flex items-center justify-center gap-2 text-sm font-medium text-cyan hover:text-ink"
              >
                <ArrowLeft size={15} /> Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                type="email"
                name="email"
                label="Email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={Mail}
                autoComplete="email"
                error={error}
                required
              />

              <Button
                type="submit"
                fullWidth
                loading={loading}
                rightIcon={<Send size={16} />}
              >
                Send reset link
              </Button>

              <Link
                to="/login"
                className="flex items-center justify-center gap-2 pt-1 text-sm font-medium text-muted hover:text-ink"
              >
                <ArrowLeft size={15} /> Back to sign in
              </Link>
            </form>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
