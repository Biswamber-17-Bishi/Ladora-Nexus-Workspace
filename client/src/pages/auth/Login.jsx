import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight, Sparkles, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import { loginUser, verifyLoginOtp } from "../../services/authService";
import { useAuth } from "../../context/auth";
import { modules } from "../../data/modules";

import Logo from "../../components/ui/Logo";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [mfaRequired, setMfaRequired] = useState(false);
  const [riskToken, setRiskToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (riskToken) {
        const data = await verifyLoginOtp({ riskToken, otp: mfaCode });
        login(data.token, data.user);
        toast.success("Welcome back to Ladora Nexus!");
        setTimeout(() => navigate("/dashboard"), 800);
        return;
      }

      const data = await loginUser({
        ...formData,
        ...(mfaCode ? { mfaCode } : {}),
      });

      if (data.mfaRequired) {
        setMfaRequired(true);
        toast.error(data.message);
      } else if (data.riskOtpRequired) {
        setRiskToken(data.riskToken);
        setMfaRequired(false);
        setMfaCode("");
        toast.success(data.message);
      } else if (data.success) {
        login(data.token, data.user);
        toast.success("Welcome back to Ladora Nexus!");
        setTimeout(() => navigate("/dashboard"), 800);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
      toast.error("Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 py-8 sm:px-6 lg:px-8">
      {/* Ambient background — bounded, never full-viewport motion */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-32 -top-24 h-[320px] w-[320px] rounded-full bg-accent/20 blur-[140px]" />
        <div className="absolute -bottom-32 -right-24 h-[360px] w-[360px] rounded-full bg-cyan/10 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.05),transparent_60%)]" />
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Marketing column */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="hidden lg:block"
        >
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-cyan/25 bg-cyan/10 px-4 py-2 text-sm font-medium text-cyan">
            <Sparkles size={16} aria-hidden="true" />
            AI-powered workspace
          </div>

          <h1 className="mt-8 text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-ink lg:text-5xl">
            Welcome back to your intelligent workspace.
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
            Continue with AI chat, document intelligence, translation, email
            drafting, voice assistance, and more from one secure dashboard.
          </p>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {modules.map((module) => (
              <div
                key={module.title}
                className="rounded-2xl border border-line bg-surface-1/70 px-4 py-4 text-sm font-medium text-ink backdrop-blur-xl"
              >
                {module.title}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Auth card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mx-auto w-full max-w-[440px]"
        >
          <Card className="w-full p-6 sm:p-8">
            <Logo center />

            <h2 className="mt-7 text-center text-2xl font-semibold tracking-[-0.01em] text-ink sm:text-3xl">
              Sign in
            </h2>
            <p className="mt-3 text-center text-sm leading-7 text-muted">
              Access your secure Ladora Nexus workspace.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <Input
                type="email"
                name="email"
                label="Email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                icon={Mail}
                autoComplete="email"
                required
              />
              <Input
                type="password"
                name="password"
                label="Password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                icon={Lock}
                autoComplete="current-password"
                required
              />

              {(mfaRequired || riskToken) && (
                <Input
                  type="text"
                  name="mfaCode"
                  label={
                    riskToken
                      ? "Email verification code"
                      : "Authenticator or recovery code"
                  }
                  placeholder={riskToken ? "123456" : "123456 or XXXX-XXXX-XXXX"}
                  value={mfaCode}
                  onChange={(e) =>
                    setMfaCode(
                      riskToken
                        ? e.target.value.replace(/\D/g, "").slice(0, 6)
                        : e.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9-]/g, "")
                            .slice(0, 14)
                    )
                  }
                  icon={ShieldCheck}
                  autoComplete="one-time-code"
                  inputMode={riskToken ? "numeric" : "text"}
                  autoFocus
                  required
                />
              )}

              <Button
                type="submit"
                fullWidth
                loading={loading}
                className="mt-2"
                rightIcon={<ArrowRight size={18} />}
              >
                Sign in
              </Button>
            </form>

            <div className="mt-7 border-t border-line pt-5 text-center text-sm text-muted">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-cyan transition-colors hover:text-ink"
              >
                Create account
              </Link>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
