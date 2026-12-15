import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Phone,
  ArrowLeft,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import {
  getOtpStatus,
  registerUser,
  requestRegistrationOtp,
  resendRegistrationOtp,
  verifyPhoneOtp,
  verifyRegistrationOtp,
} from "../../services/authService";
import { useAuth } from "../../context/auth";
import { modules } from "../../data/modules";
import Logo from "../../components/ui/Logo";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { fieldClass } from "../../styles/fieldClasses";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

const STEP_COPY = {
  details: {
    title: "Create account",
    subtitle: "Join Ladora Nexus in less than a minute.",
  },
  email: {
    title: "Verify your email",
    subtitle: "Enter the 6-digit code we sent to your inbox.",
  },
  phone: {
    title: "Verify your phone",
    subtitle: "Enter the 6-digit code we sent by SMS.",
  },
  done: {
    title: "You're all set",
    subtitle: "Your account is verified and ready.",
  },
};

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();

  // OTP registration is used only when the server can actually deliver email.
  const [otpEnabled, setOtpEnabled] = useState(false);
  const [step, setStep] = useState("details");
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [code, setCode] = useState("");
  const [privacyCode, setPrivacyCode] = useState("");
  const [savedCode, setSavedCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    let alive = true;

    getOtpStatus()
      .then((data) => {
        if (alive) setOtpEnabled(Boolean(data?.email));
      })
      .catch(() => {
        /* keep the classic registration flow */
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const finish = (data) => {
    login(data.token, data.user);
    setPrivacyCode(data.privacyCode || "");
    setStep("done");
  };

  const handleDetails = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      if (!otpEnabled) {
        // Classic flow, unchanged, until an email provider is configured.
        const data = await registerUser(formData);

        if (data.success) {
          toast.success("Account created successfully!");
          setTimeout(() => navigate("/login"), 900);
        } else {
          toast.error(data.message);
        }
        return;
      }

      const data = await requestRegistrationOtp(formData);
      toast.success(data.message);
      setStep("email");
      setResendIn(RESEND_SECONDS);
    } catch (error) {
      toast.error(error.message || "Could not start registration.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();

    if (code.length < OTP_LENGTH) {
      toast.error("Enter the 6-digit code.");
      return;
    }

    setLoading(true);

    try {
      if (step === "email") {
        const data = await verifyRegistrationOtp({
          email: formData.email,
          otp: code,
        });

        if (data.phoneVerificationRequired) {
          toast.success(data.message);
          setStep("phone");
          setCode("");
          setResendIn(RESEND_SECONDS);
        } else {
          finish(data);
        }
      } else {
        const data = await verifyPhoneOtp({
          email: formData.email,
          otp: code,
        });
        finish(data);
      }
    } catch (error) {
      toast.error(error.message || "Invalid or expired verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0) return;

    try {
      const data = await resendRegistrationOtp(formData.email);
      toast.success(data.message);
      setResendIn(RESEND_SECONDS);
    } catch (error) {
      toast.error(error.message || "Could not resend the code.");
    }
  };

  const copy = STEP_COPY[step];

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 py-8 sm:px-6 lg:px-8">
      {/* Ambient background — mirrors Login for spatial consistency */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-32 -top-24 h-[340px] w-[340px] rounded-full bg-accent/20 blur-[140px]" />
        <div className="absolute -bottom-32 -left-24 h-[320px] w-[320px] rounded-full bg-cyan/10 blur-[140px]" />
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
            A connected AI workspace
          </div>

          <h1 className="mt-8 text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-ink lg:text-5xl">
            Create your workspace and unlock the full ecosystem.
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
            Secure your account and start using chat, document intelligence,
            translation, image generation, and more in one connected experience.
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
          className="mx-auto w-full max-w-[480px]"
        >
          <Card className="w-full p-6 sm:p-8">
            <Logo center />

            <h2 className="mt-7 text-center text-2xl font-semibold tracking-[-0.01em] text-ink sm:text-3xl">
              {copy.title}
            </h2>
            <p className="mt-3 text-center text-sm leading-7 text-muted">
              {copy.subtitle}
            </p>

            {step === "details" && (
              <form onSubmit={handleDetails} className="mt-7 space-y-4">
                <Input
                  type="text"
                  name="fullName"
                  label="Full name"
                  placeholder="Enter your name"
                  value={formData.fullName}
                  onChange={handleChange}
                  icon={User}
                  autoComplete="name"
                  required
                />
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

                {otpEnabled && (
                  <Input
                    type="tel"
                    name="phone"
                    label="Phone (optional)"
                    placeholder="+919876543210"
                    value={formData.phone}
                    onChange={handleChange}
                    icon={Phone}
                    autoComplete="tel"
                    helperText="Include the country code to enable SMS verification."
                  />
                )}

                <Input
                  type="password"
                  name="password"
                  label="Password"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleChange}
                  icon={Lock}
                  autoComplete="new-password"
                  required
                />

                <Button
                  type="submit"
                  fullWidth
                  loading={loading}
                  className="mt-2"
                  rightIcon={<ArrowRight size={18} />}
                >
                  {otpEnabled ? "Continue" : "Create account"}
                </Button>
              </form>
            )}

            {(step === "email" || step === "phone") && (
              <form onSubmit={handleVerify} className="mt-7 space-y-4">
                <div className="rounded-xl border border-line bg-surface-1 p-3 text-center text-xs leading-5 text-muted">
                  Code sent to{" "}
                  <span className="font-medium text-ink">
                    {step === "email" ? formData.email : formData.phone}
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="otp-code"
                    className="mb-2 block text-sm font-medium text-muted"
                  >
                    Verification code
                  </label>
                  <input
                    id="otp-code"
                    value={code}
                    onChange={(event) =>
                      setCode(
                        event.target.value
                          .replace(/\D/g, "")
                          .slice(0, OTP_LENGTH)
                      )
                    }
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={OTP_LENGTH}
                    placeholder="000000"
                    autoFocus
                    className={`${fieldClass} text-center text-lg tracking-[0.5em]`}
                  />
                </div>

                <Button type="submit" fullWidth loading={loading}>
                  Verify code
                </Button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("details");
                      setCode("");
                    }}
                    className="inline-flex items-center gap-1 text-muted hover:text-ink"
                  >
                    <ArrowLeft size={13} /> Start over
                  </button>

                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendIn > 0}
                    className="font-medium text-cyan disabled:cursor-not-allowed disabled:text-faint"
                  >
                    {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                  </button>
                </div>
              </form>
            )}

            {step === "done" && (
              <div className="mt-7 space-y-4">
                <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-emerald-100">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <ShieldCheck size={16} /> Your Ladora Privacy Code
                  </p>
                  <p className="mt-3 rounded-xl bg-black/30 px-3 py-3 text-center font-mono text-lg tracking-wider text-ink">
                    {privacyCode}
                  </p>
                  <p className="mt-2 text-xs leading-5">
                    Save it now — it is shown only once. It identifies your
                    account for support and can never be used to sign in.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 text-xs leading-5 text-muted">
                  <input
                    type="checkbox"
                    checked={savedCode}
                    onChange={(event) => setSavedCode(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-cyan"
                  />
                  I have saved my Privacy Code somewhere safe.
                </label>

                <Button
                  fullWidth
                  disabled={!savedCode}
                  onClick={() => navigate("/dashboard")}
                >
                  Continue to workspace
                </Button>
              </div>
            )}

            {step === "details" && (
              <div className="mt-7 border-t border-line pt-5 text-center text-sm text-muted">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-cyan transition-colors hover:text-ink"
                >
                  Sign in
                </Link>
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
