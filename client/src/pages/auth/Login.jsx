import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";

import { loginUser } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";

import Logo from "../../components/ui/Logo";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);

    try {
      const data = await loginUser(formData);

      if (data.success) {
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
    <>
      <Toaster position="top-right" />

      <div className="relative min-h-screen overflow-hidden bg-slate-950">

        {/* Background */}

        <div className="absolute -left-40 top-0 h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[140px]" />

        <div className="absolute bottom-0 right-0 h-[500px] w-[500px] rounded-full bg-violet-600/20 blur-[140px]" />

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.05),transparent_60%)]" />

        <div className="relative mx-auto flex min-h-screen max-w-7xl items-center px-6 lg:grid lg:grid-cols-2 lg:gap-16">

          {/* Left */}

          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="hidden lg:block"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-5 py-2 text-sm text-blue-300">
              <Sparkles size={16} />
              AI Powered Workspace
            </div>

            <h1 className="mt-8 text-6xl font-bold leading-tight text-white">
              Welcome
              <br />
              Back.
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-slate-400">
              Sign in to continue using AI Chat, PDF Intelligence,
              Email Generator, Voice Assistant, Image AI,
              Translation, and your personal productivity dashboard.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-5">

              {[
                "AI Chat",
                "PDF AI",
                "Translator",
                "Voice AI",
                "Email AI",
                "Image AI",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-white backdrop-blur-xl"
                >
                  {item}
                </div>
              ))}

            </div>
          </motion.div>

          {/* Right */}

          <motion.div
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto w-full max-w-md"
          >
            <Card>

              <Logo />

              <h2 className="mt-8 text-center text-3xl font-bold text-white">
                Sign In
              </h2>

              <p className="mt-4 text-center leading-7 text-slate-400">
                Access your secure Ladora Nexus workspace.
              </p>

              <form
                onSubmit={handleSubmit}
                className="mt-8 space-y-5"
              >
                <Input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={handleChange}
                  icon={Mail}
                />

                <Input
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  icon={Lock}
                />

                <Button
                  type="submit"
                  loading={loading}
                >
                  <span className="flex items-center justify-center gap-2">
                    Sign In
                    <ArrowRight size={18} />
                  </span>
                </Button>
              </form>

              <div className="mt-8 border-t border-white/10 pt-6 text-center text-slate-400">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-blue-400 transition hover:text-blue-300"
                >
                  Create Account
                </Link>
              </div>

            </Card>
          </motion.div>

        </div>
      </div>
    </>
  );
}