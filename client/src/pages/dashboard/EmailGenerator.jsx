import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Check,
  Copy,
  CornerDownLeft,
  Mail,
  MailCheck,
  PencilLine,
  RotateCcw,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";

import PageHeader from "../../components/shared/PageHeader";
import Panel from "../../components/shared/Panel";
import ModuleShell from "../../components/shared/ModuleShell";
import LanguageSelect from "../../components/shared/LanguageSelect";
import Button from "../../components/ui/Button";
import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";
import BASE_URL from "../../services/api";
import { getOutputLanguage } from "../../lib/outputLanguage";

const TONES = [
  { name: "Professional", hint: "Neutral and polished" },
  { name: "Formal", hint: "Strict and respectful" },
  { name: "Friendly", hint: "Warm and approachable" },
  { name: "Polite", hint: "Considerate tone" },
  { name: "Persuasive", hint: "Sells the ask" },
  { name: "Confident", hint: "Direct and assured" },
  { name: "Apologetic", hint: "Owns the mistake" },
  { name: "Casual", hint: "Relaxed and brief" },
];

const PURPOSES = [
  "Apply for an internship",
  "Request a meeting",
  "Follow up on an application",
  "Thank the interviewer",
  "Ask for a deadline extension",
  "Introduce myself to a client",
];

const EMPTY_FORM = {
  recipient: "",
  purpose: "",
  context: "",
  tone: "Professional",
};

export default function EmailGenerator() {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [generatedEmail, setGeneratedEmail] = useState({
    subject: "",
    body: "",
  });
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);

  const hasEmail = Boolean(generatedEmail.body);

  const stats = useMemo(() => {
    const words = generatedEmail.body.trim()
      ? generatedEmail.body.trim().split(/\s+/).length
      : 0;

    return {
      words,
      characters: generatedEmail.body.length,
      readTime: Math.max(1, Math.round(words / 200)),
    };
  }, [generatedEmail.body]);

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

      const response = await fetch(`${BASE_URL}/email/generate`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify({
          ...formData,
          language: getOutputLanguage(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to generate email.");
      }

      setGeneratedEmail({
        subject: result.email?.subject || "",
        body: result.email?.body || "",
      });
      setEditing(false);

      toast.success("Email generated successfully!");
    } catch (error) {
      console.error("Email Generation Error:", error);

      toast.error(error.message || "Failed to generate email.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Copy
  // ==========================
  const copySubject = async () => {
    if (!generatedEmail.subject) {
      toast.error("No subject to copy.");
      return;
    }

    try {
      await navigator.clipboard.writeText(generatedEmail.subject);
      toast.success("Subject copied!");
    } catch {
      toast.error("Could not copy subject.");
    }
  };

  const copyEmail = async () => {
    if (!generatedEmail.body) {
      toast.error("No email to copy.");
      return;
    }

    const email = generatedEmail.subject
      ? `Subject: ${generatedEmail.subject}\n\n${generatedEmail.body}`
      : generatedEmail.body;

    try {
      await navigator.clipboard.writeText(email);
      toast.success("Email copied!");
    } catch {
      toast.error("Could not copy email.");
    }
  };

  const handleClear = () => {
    setFormData(EMPTY_FORM);

    setGeneratedEmail({
      subject: "",
      body: "",
    });
    setEditing(false);

    toast.success("Email cleared.");
  };

  // Enter generates from any field; Shift+Enter keeps a new line in the
  // context box so multi-line notes still work.
  const handleFieldKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!loading) handleGenerate();
    }
  };

  return (
    <ModuleShell module="email" className="space-y-6 text-ink">
      <PageHeader
        eyebrow="Correspondence"
        icon={Mail}
        title="Write the email, not the draft"
        description="Give the assistant a recipient, a purpose, and any context. It drafts the subject and body; you refine the details."
        actions={
          <>
            <LanguageSelect id="email-language" />
            {hasEmail && (
              <Button
                plain
                variant="secondary"
                size="md"
                onClick={handleGenerate}
                disabled={loading}
                loading={loading}
                leftIcon={<RotateCcw size={16} />}
              >
                Regenerate
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* Composer form */}
        <div className="space-y-4">
          <Panel
            icon={PencilLine}
            title="Email details"
            description="The clearer the purpose, the tighter the draft."
          >
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="email-recipient"
                  className="mb-1.5 block text-xs font-medium text-muted"
                >
                  Recipient
                </label>

                <div className="relative">
                  <User
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
                  />
                  <input
                    id="email-recipient"
                    type="text"
                    name="recipient"
                    value={formData.recipient}
                    onChange={handleChange}
                    onKeyDown={handleFieldKeyDown}
                    className={`${fieldClass} pl-9`}
                    placeholder="HR Manager, professor, client…"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="email-purpose"
                  className="mb-1.5 block text-xs font-medium text-muted"
                >
                  Purpose <span className="text-red-400">*</span>
                </label>

                <input
                  id="email-purpose"
                  type="text"
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleChange}
                  onKeyDown={handleFieldKeyDown}
                  className={fieldClass}
                  placeholder="Apply for the frontend internship"
                  aria-required="true"
                />

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PURPOSES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, purpose: item }))
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                        formData.purpose === item
                          ? "module-chip"
                          : "border-line bg-surface-2/50 text-faint hover:border-[var(--module-ring)] hover:text-ink"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p
                  id="email-tone-label"
                  className="mb-1.5 text-xs font-medium text-muted"
                >
                  Tone
                </p>

                <div
                  role="group"
                  aria-labelledby="email-tone-label"
                  className="flex flex-wrap gap-1.5"
                >
                  {TONES.map((tone) => {
                    const active = formData.tone === tone.name;

                    return (
                      <button
                        key={tone.name}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, tone: tone.name }))
                        }
                        aria-pressed={active}
                        title={tone.hint}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "module-chip"
                            : "border-line bg-surface-2/50 text-muted hover:border-[var(--module-ring)] hover:text-ink"
                        }`}
                      >
                        {active && <Check size={11} aria-hidden="true" />}
                        {tone.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="email-context"
                  className="mb-1.5 block text-xs font-medium text-muted"
                >
                  Additional context
                </label>

                <textarea
                  id="email-context"
                  rows={6}
                  name="context"
                  value={formData.context}
                  onChange={handleChange}
                  onKeyDown={handleFieldKeyDown}
                  className={fieldAreaClass}
                  placeholder="Anything the email must mention — dates, links, achievements, constraints…"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  plain
                  variant="module"
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  loading={loading}
                  leftIcon={<Sparkles size={17} />}
                  className="flex-1"
                >
                  {loading ? "Generating…" : hasEmail ? "Generate again" : "Generate email"}
                </Button>

                <Button
                  plain
                  variant="secondary"
                  type="button"
                  onClick={handleClear}
                  leftIcon={<Trash2 size={16} />}
                >
                  Clear
                </Button>
              </div>
            </div>
          </Panel>

          <p className="px-1 text-xs leading-5 text-faint">
            <span className="font-medium" style={{ color: "var(--module-text)" }}>
              Tip:
            </span>{" "}
            mention the role, company, and one concrete reason you fit — the
            assistant will weave it into the draft. Press{" "}
            <span className="font-medium text-muted">Enter</span> to generate,
            or <span className="font-medium text-muted">Shift+Enter</span> for a
            new line.
          </p>
        </div>

        {/* Preview */}
        <Panel
          icon={MailCheck}
          title="Preview"
          description={
            hasEmail
              ? "Rendered exactly as it will read in an inbox."
              : "Your generated email will be previewed here."
          }
          actions={
            hasEmail && (
              <>
                <Button
                  plain
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing((prev) => !prev)}
                  leftIcon={editing ? <MailCheck size={15} /> : <PencilLine size={15} />}
                >
                  {editing ? "Preview" : "Edit"}
                </Button>
                <Button
                  plain
                  variant="moduleSoft"
                  size="sm"
                  onClick={copyEmail}
                  leftIcon={<Copy size={15} />}
                >
                  Copy
                </Button>
              </>
            )
          }
        >
          {hasEmail ? (
            <div className="space-y-4">
              {/* Header row */}
              <div className="overflow-hidden rounded-xl border border-line bg-bg-deep/40">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                      Subject
                    </p>

                    {editing ? (
                      <input
                        aria-label="Email subject"
                        type="text"
                        value={generatedEmail.subject}
                        onChange={(e) =>
                          setGeneratedEmail((prev) => ({
                            ...prev,
                            subject: e.target.value,
                          }))
                        }
                        className="mt-1 w-full border-0 bg-transparent p-0 text-sm font-semibold text-ink outline-none placeholder:text-faint"
                        placeholder="Subject line"
                      />
                    ) : (
                      <p className="mt-1 break-words text-sm font-semibold text-ink">
                        {generatedEmail.subject || "No subject"}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={copySubject}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                    aria-label="Copy subject"
                    title="Copy subject"
                  >
                    <Copy size={14} />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-[11px] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <User size={12} aria-hidden="true" />
                    {formData.recipient || "Recipient"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={12} aria-hidden="true" />
                    {formData.tone}
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1.5">
                    <CornerDownLeft size={12} aria-hidden="true" />
                    {stats.words} words · {stats.readTime} min read
                  </span>
                </div>
              </div>

              {/* Body */}
              {editing ? (
                <textarea
                  aria-label="Email body"
                  rows={18}
                  value={generatedEmail.body}
                  onChange={(e) =>
                    setGeneratedEmail((prev) => ({
                      ...prev,
                      body: e.target.value,
                    }))
                  }
                  className={`${fieldAreaClass} font-[inherit]`}
                  placeholder="Your email body"
                />
              ) : (
                <div className="min-h-[340px] whitespace-pre-wrap break-words rounded-xl border border-line bg-surface-1 px-4 py-4 text-sm leading-7 text-muted">
                  {generatedEmail.body}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-faint">
                <span>{stats.characters} characters</span>
                <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: "var(--module-text)" }}>
                  <Sparkles size={12} aria-hidden="true" />
                  Draft ready
                </span>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-bg-deep/30 px-6 py-12 text-center">
              <span className="module-icon mb-5 flex h-14 w-14 items-center justify-center rounded-2xl">
                <Mail size={26} aria-hidden="true" />
              </span>

              <p className="text-base font-semibold text-ink">
                No draft yet
              </p>
              <p className="mt-1 max-w-sm text-sm leading-6 text-faint">
                Fill in the details on the left and hit{" "}
                <strong className="font-semibold text-muted">Generate email</strong>{" "}
                — you&apos;ll get a subject line and a full body you can edit
                inline.
              </p>
            </div>
          )}
        </Panel>
      </div>
    </ModuleShell>
  );
}
