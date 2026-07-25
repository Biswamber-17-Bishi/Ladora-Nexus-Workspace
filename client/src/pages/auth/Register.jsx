import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";

import { registerUser } from "../../services/authService";

import Logo from "../../components/ui/Logo";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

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
      const data = await registerUser(formData);

      if (data.success) {
        toast.success("Account created successfully!");

        setTimeout(() => {
          navigate("/login");
        }, 900);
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
    <>
      <Toaster position="top-right" />

      <div className="relative min-h-screen overflow-hidden bg-slate-950">

        {/* Background */}

        <div className="absolute -right-40 top-0 h-[500px] w-[500px] rounded-full bg-violet-600/20 blur-[140px]" />

        <div className="absolute bottom-0 left-0 h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[140px]" />

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.05),transparent_60%)]" />

        <div className="relative mx-auto flex min-h-screen max-w-7xl items-center px-6 lg:grid lg:grid-cols-2 lg:gap-16">

          {/* Left */}

          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="hidden lg:block"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-5 py-2 text-sm text-violet-300">
              <Sparkles size={16} />
              Join the Future
            </div>

            <h1 className="mt-8 text-6xl font-bold leading-tight text-white">
              Create Your
              <br />
              Account.
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-slate-400">
              Start using Ladora Nexus and unlock AI Chat, PDF Intelligence,
              Voice AI, Translation, Email Generator, Image AI and your
              personal AI workspace.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-5">
              {[
                "Secure Login",
                "Cloud Storage",
                "AI Workspace",
                "Fast Dashboard",
                "JWT Protected",
                "Gemini AI",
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
                Create Account
              </h2>

              <p className="mt-4 text-center leading-7 text-slate-400">
                Join Ladora Nexus in less than a minute.
              </p>

              <form
                onSubmit={handleSubmit}
                className="mt-8 space-y-5"
              >
                <Input
                  type="text"
                  name="fullName"
                  placeholder="Full Name"
                  value={formData.fullName}
                  onChange={handleChange}
                  icon={User}
                />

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
                    Create Account
                    <ArrowRight size={18} />
                  </span>
                </Button>
              </form>

              <div className="mt-8 border-t border-white/10 pt-6 text-center text-slate-400">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-blue-400 transition hover:text-blue-300"
                >
                  Sign In
                </Link>
              </div>

            </Card>
          </motion.div>

        </div>
      </div>
    </>
  );
}