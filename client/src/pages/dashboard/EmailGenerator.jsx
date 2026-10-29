import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";
import { useState } from "react";
import toast from "react-hot-toast";

import Button from "../../components/ui/Button";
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
      <div className="space-y-6">
        {/* ==========================
            Header
        ========================== */}
        <div className="rounded-card border border-line bg-surface-1 p-8 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-accent/10 p-3">
              <Mail
                size={32}
                className="text-cyan"
              />
            </div>

            <div>
              <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                AI Email Generator
              </h1>

              <p className="mt-2 text-muted">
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
          <div className="rounded-card border border-line bg-surface-1 p-6 shadow-xl">
            <h2 className="mb-6 text-xl font-semibold text-ink">
              Email Details
            </h2>

            <div className="space-y-5">
              {/* Recipient */}
              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Recipient
                </label>

                <input
                  type="text"
                  name="recipient"
                  value={formData.recipient}
                  onChange={handleChange}
                  className={fieldClass}
                  placeholder="HR Manager, Professor, Client..."
                />
              </div>

              {/* Purpose */}
              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Email Purpose *
                </label>

                <input
                  type="text"
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleChange}
                  className={fieldClass}
                  placeholder="Apply for an internship..."
                />
              </div>

              {/* Tone */}
              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Tone
                </label>

                <select
                  name="tone"
                  value={formData.tone}
                  onChange={handleChange}
                  className={fieldClass}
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
                <label className="mb-2 block text-sm font-medium text-muted">
                  Additional Context
                </label>

                <textarea
                  rows={8}
                  name="context"
                  value={formData.context}
                  onChange={handleChange}
                  className={fieldAreaClass}
                  placeholder="Provide important information that should be included in the email..."
                />
              </div>

              {/* Buttons */}
              <div className="flex flex-wrap gap-3">
                <Button
                  plain
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex-1"
                  leftIcon={<Sparkles size={19} />}
                >
                  {loading
                    ? "Generating..."
                    : "Generate Email"}
                </Button>

                <Button
                  plain
                  variant="secondary"
                  type="button"
                  onClick={handleClear}
                  leftIcon={<Trash2 size={18} />}
                >
                  Clear
                </Button>
              </div>
            </div>
          </div>

          {/* ==========================
              RIGHT - Generated Email
          ========================== */}
          <div className="rounded-card border border-line bg-surface-1 p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-ink">
                Generated Email
              </h2>

              {generatedEmail.body && (
                <Button
                  plain
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  variant="ghost"
                  size="sm"
                  leftIcon={<RotateCcw size={16} />}
                >
                  Regenerate
                </Button>
              )}
            </div>

            <div className="space-y-5">
              {/* Subject */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-muted">
                    Subject
                  </label>

                  <Button
                    plain
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={copySubject}
                    leftIcon={<Copy size={15} />}
                  >
                    Copy
                  </Button>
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
                  className={fieldClass}
                  placeholder="AI generated subject will appear here..."
                />
              </div>

              {/* Body */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-muted">
                    Email Body
                  </label>

                  <Button
                    plain
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={copyEmail}
                    leftIcon={<Copy size={15} />}
                  >
                    Copy Email
                  </Button>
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
                  className={fieldClass}
                  placeholder="Your generated email will appear here..."
                />
              </div>

              {/* Empty State */}
              {!generatedEmail.body && (
                <div className="rounded-2xl border border-dashed border-line bg-surface-2/40 p-8 text-center">
                  <Mail
                    size={38}
                    className="mx-auto mb-3 text-faint"
                  />

                  <p className="font-medium text-muted">
                    Your email will appear here
                  </p>

                  <p className="mt-1 text-sm text-faint">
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