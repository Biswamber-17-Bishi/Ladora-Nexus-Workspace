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
    <>
      <Toaster position="top-right" />
      <div className="relative min-h-screen overflow-hidden bg-[#050816]">
        <div className="absolute -right-16 top-0 h-[340px] w-[340px] rounded-full bg-violet-600/20 blur-[140px]" />
        <div className="absolute bottom-0 left-0 h-[320px] w-[320px] rounded-full bg-blue-600/20 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.05),transparent_60%)]" />

        <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:px-8 xl:px-10">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="hidden lg:flex lg:flex-col lg:justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-sm font-medium text-violet-300">
              <Sparkles size={16} />
              Join the future of AI work
            </div>
            <h1 className="mt-8 text-4xl font-semibold leading-tight text-white lg:text-5xl">Create your workspace and unlock the full ecosystem.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-400">
              Secure your account and start using chat, document intelligence, translation, image generation, and more in one connected experience.
            </p>
            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              {['Secure account', 'AI workspace', 'Fast dashboard', 'JWT protected', 'Gemini AI', 'Modern UI'].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 text-sm font-medium text-slate-200 backdrop-blur-xl">
                  {item}
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="mx-auto flex w-full max-w-[480px] items-center">
            <Card className="w-full p-6 sm:p-8">
              <Logo center />
              <h2 className="mt-7 text-center text-2xl font-semibold text-white sm:text-3xl">Create account</h2>
              <p className="mt-3 text-center text-sm leading-7 text-slate-400">Join Ladora Nexus in less than a minute.</p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                <Input type="text" name="fullName" label="Full name" placeholder="Enter your name" value={formData.fullName} onChange={handleChange} icon={User} />
                <Input type="email" name="email" label="Email" placeholder="Enter your email" value={formData.email} onChange={handleChange} icon={Mail} />
                <Input type="password" name="password" label="Password" placeholder="Create a password" value={formData.password} onChange={handleChange} icon={Lock} />
                <Button type="submit" loading={loading} className="mt-2">
                  <span className="flex items-center justify-center gap-2">
                    Create Account
                    <ArrowRight size={18} />
                  </span>
                </Button>
              </form>

              <div className="mt-7 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-cyan-300 transition hover:text-cyan-200">
                  Sign in
                </Link>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </>
  );
}