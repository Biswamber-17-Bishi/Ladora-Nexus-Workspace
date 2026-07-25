import { useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  Mail,
  Sparkles,
  Copy,
  RotateCcw,
  Trash2,
} from "lucide-react";

import BASE_URL from "../../services/api";

export default function EmailGenerator() {
  const [formData, setFormData] = useState({
    recipient: "",
    purpose: "",
    context: "",
    tone: "Professional",
  });

  const [generatedEmail, setGeneratedEmail] = useState({
    subject: "",
    body: "",
  });

  const [loading, setLoading] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500";

  // ==========================
  // Handle Form Change
  // ==========================
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ==========================
  // Generate Email
  // ==========================
  const handleGenerate = async () => {
    if (!formData.purpose.trim()) {
      toast.error("Please enter the purpose of the email.");
      return;
    }

    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      if (!token) {
        toast.error("Please login again.");
        return;
      }

      const response = await fetch(
        `${BASE_URL}/email/generate`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify(formData),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to generate email."
        );
      }

      setGeneratedEmail({
        subject: result.email?.subject || "",
        body: result.email?.body || "",
      });

      toast.success("Email generated successfully!");
    } catch (error) {
      console.error("Email Generation Error:", error);

      toast.error(
        error.message || "Failed to generate email."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Copy Subject
  // ==========================
  const copySubject = async () => {
    if (!generatedEmail.subject) {
      toast.error("No subject to copy.");
      return;
    }

    await navigator.clipboard.writeText(
      generatedEmail.subject
    );

    toast.success("Subject copied!");
  };

  // ==========================
  // Copy Complete Email
  // ==========================
  const copyEmail = async () => {
    if (!generatedEmail.body) {
      toast.error("No email to copy.");
      return;
    }

    const email = generatedEmail.subject
      ? `Subject: ${generatedEmail.subject}\n\n${generatedEmail.body}`
      : generatedEmail.body;

    await navigator.clipboard.writeText(email);

    toast.success("Email copied!");
  };

  // ==========================
  // Clear Everything
  // ==========================
  const handleClear = () => {
    setFormData({
      recipient: "",
      purpose: "",
      context: "",
      tone: "Professional",
    });

    setGeneratedEmail({
      subject: "",
      body: "",
    });

    toast.success("Email cleared.");
  };

  return (
    <>
      <Toaster position="top-right" />

      <div className="space-y-6">
        {/* ==========================
            Header
        ========================== */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-blue-600/20 p-3">
              <Mail
                size={32}
                className="text-blue-400"
              />
            </div>

            <div>
              <h1 className="text-4xl font-bold text-white">
                AI Email Generator
              </h1>

              <p className="mt-2 text-slate-400">
                Create professional emails using AI in
                seconds.
              </p>
            </div>
          </div>
        </div>

        {/* ==========================
            Main Layout
        ========================== */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* ==========================
              LEFT - Email Details
          ========================== */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
            <h2 className="mb-6 text-2xl font-bold text-white">
              Email Details
            </h2>

            <div className="space-y-5">
              {/* Recipient */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Recipient
                </label>

                <input
                  type="text"
                  name="recipient"
                  value={formData.recipient}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="HR Manager, Professor, Client..."
                />
              </div>

              {/* Purpose */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Email Purpose *
                </label>

                <input
                  type="text"
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Apply for an internship..."
                />
              </div>

              {/* Tone */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Tone
                </label>

                <select
                  name="tone"
                  value={formData.tone}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option>Professional</option>
                  <option>Formal</option>
                  <option>Friendly</option>
                  <option>Polite</option>
                  <option>Persuasive</option>
                  <option>Confident</option>
                  <option>Apologetic</option>
                  <option>Casual</option>
                </select>
              </div>

              {/* Context */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Additional Context
                </label>

                <textarea
                  rows={8}
                  name="context"
                  value={formData.context}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Provide important information that should be included in the email..."
                />
              </div>

              {/* Buttons */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles size={19} />

                  {loading
                    ? "Generating..."
                    : "Generate Email"}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 font-semibold text-slate-300 transition hover:bg-slate-700"
                >
                  <Trash2 size={18} />
                  Clear
                </button>
              </div>
            </div>
          </div>

          {/* ==========================
              RIGHT - Generated Email
          ========================== */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">
                Generated Email
              </h2>

              {generatedEmail.body && (
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex items-center gap-2 text-sm font-medium text-purple-400 transition hover:text-purple-300"
                >
                  <RotateCcw size={16} />
                  Regenerate
                </button>
              )}
            </div>

            <div className="space-y-5">
              {/* Subject */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-300">
                    Subject
                  </label>

                  <button
                    type="button"
                    onClick={copySubject}
                    className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300"
                  >
                    <Copy size={15} />
                    Copy
                  </button>
                </div>

                <input
                  type="text"
                  value={generatedEmail.subject}
                  onChange={(e) =>
                    setGeneratedEmail((prev) => ({
                      ...prev,
                      subject: e.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="AI generated subject will appear here..."
                />
              </div>

              {/* Body */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-300">
                    Email Body
                  </label>

                  <button
                    type="button"
                    onClick={copyEmail}
                    className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300"
                  >
                    <Copy size={15} />
                    Copy Email
                  </button>
                </div>

                <textarea
                  rows={20}
                  value={generatedEmail.body}
                  onChange={(e) =>
                    setGeneratedEmail((prev) => ({
                      ...prev,
                      body: e.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Your generated email will appear here..."
                />
              </div>

              {/* Empty State */}
              {!generatedEmail.body && (
                <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-800/40 p-8 text-center">
                  <Mail
                    size={38}
                    className="mx-auto mb-3 text-slate-500"
                  />

                  <p className="font-medium text-slate-300">
                    Your email will appear here
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Enter the email details and click
                    Generate Email.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}