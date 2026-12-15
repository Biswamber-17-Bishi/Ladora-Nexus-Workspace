import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import { registerUser } from "../../services/authService";
import { modules } from "../../data/modules";
import Logo from "../../components/ui/Logo";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ fullName: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = await registerUser(formData);

      if (data.success) {
        toast.success("Account created successfully!");
        setTimeout(() => navigate("/login"), 900);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
      toast.error("Server Error");
    } finally {
      setLoading(false);
    }
  };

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
              Create account
            </h2>
            <p className="mt-3 text-center text-sm leading-7 text-muted">
              Join Ladora Nexus in less than a minute.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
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
                Create account
              </Button>
            </form>

            <div className="mt-7 border-t border-line pt-5 text-center text-sm text-muted">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-cyan transition-colors hover:text-ink"
              >
                Sign in
              </Link>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
