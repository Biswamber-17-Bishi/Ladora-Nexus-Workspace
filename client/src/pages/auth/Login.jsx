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
  const [formData, setFormData] = useState({ email: "", password: "" });

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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
      <div className="relative min-h-screen overflow-hidden bg-[#050816]">
        <div className="absolute -left-24 top-0 h-[320px] w-[320px] rounded-full bg-blue-600/20 blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[360px] w-[360px] rounded-full bg-violet-600/20 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.06),transparent_60%)]" />

        <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 xl:px-10">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="hidden lg:flex lg:flex-col lg:justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-300">
              <Sparkles size={16} />
              AI-powered workspace
            </div>
            <h1 className="mt-8 text-4xl font-semibold leading-tight text-white lg:text-5xl">Welcome back to your intelligent workspace.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-400">
              Continue with AI chat, document intelligence, translation, email drafting, voice assistance, and more from one secure dashboard.
            </p>
            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              {['AI Chat', 'PDF AI', 'Translator', 'Voice AI', 'Email AI', 'Image AI'].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 text-sm font-medium text-slate-200 backdrop-blur-xl">
                  {item}
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="mx-auto flex w-full max-w-[440px] items-center">
            <Card className="w-full p-6 sm:p-8">
              <Logo center />
              <h2 className="mt-7 text-center text-2xl font-semibold text-white sm:text-3xl">Sign in</h2>
              <p className="mt-3 text-center text-sm leading-7 text-slate-400">Access your secure Ladora Nexus workspace.</p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                <Input type="email" name="email" label="Email" placeholder="Enter your email" value={formData.email} onChange={handleChange} icon={Mail} />
                <Input type="password" name="password" label="Password" placeholder="Enter your password" value={formData.password} onChange={handleChange} icon={Lock} />
                <Button type="submit" loading={loading} className="mt-2">
                  <span className="flex items-center justify-center gap-2">
                    Sign In
                    <ArrowRight size={18} />
                  </span>
                </Button>
              </form>

              <div className="mt-7 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
                Don’t have an account?{' '}
                <Link to="/register" className="font-semibold text-cyan-300 transition hover:text-cyan-200">
                  Create account
                </Link>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </>
  );
}