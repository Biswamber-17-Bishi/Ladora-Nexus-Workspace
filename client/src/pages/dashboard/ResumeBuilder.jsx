import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Briefcase,
  CheckCircle2,
  Circle,
  FileBadge2,
  FileDown,
  Gauge,
  Mail,
  Palette,
  Save,
  Sparkles,
  User,
} from "lucide-react";

import TemplateSelector from "../../components/resume/TemplateSelector";
import PersonalInfo from "../../components/resume/PersonalInfo";
import SummarySection from "../../components/resume/SummarySection";
import EducationSection from "../../components/resume/EducationSection";
import ExperienceSection from "../../components/resume/ExperienceSection";
import SkillsSection from "../../components/resume/SkillsSection";
import ProjectsSection from "../../components/resume/ProjectsSection";
import CertificationsSection from "../../components/resume/CertificationsSection";
import ResumeTemplatePreview from "../../components/resume/ResumeTemplatePreview";
import ATSReview from "../../components/resume/ATSReview";
import CoverLetterSection from "../../components/resume/CoverLetterSection";

import { createResume, updateResume, downloadResume } from "../../services/resumeService";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/shared/PageHeader";
import Panel from "../../components/shared/Panel";
import ModuleShell from "../../components/shared/ModuleShell";
import LanguageSelect from "../../components/shared/LanguageSelect";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "skills", label: "Skills", icon: Sparkles },
  { id: "design", label: "Design", icon: Palette },
  { id: "review", label: "ATS", icon: Gauge },
  { id: "letter", label: "Letter", icon: Mail },
];

const TEMPLATE_NAMES = {
  modern: "Modern",
  professional: "Professional",
  minimal: "Minimal",
  creative: "Creative",
  executive: "Executive",
};

export default function ResumeBuilder() {
  const [resumeId, setResumeId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [tab, setTab] = useState("profile");

  const [resumeData, setResumeData] = useState({
    title: "Untitled Resume",
    template: "modern",

    personalInfo: {
      fullName: "",
      email: "",
      phone: "",
      address: "",
      linkedin: "",
      github: "",
      portfolio: "",
    },

    jobTitle: "",
    summary: "",

    experience: [],
    skills: [],
    education: [],
    projects: [],
    certifications: [],
  });

  const readiness = useMemo(() => {
    const info = resumeData.personalInfo || {};

    const checks = [
      { label: "Full name", done: Boolean(info.fullName?.trim()) },
      { label: "Email", done: Boolean(info.email?.trim()) },
      { label: "Phone", done: Boolean(info.phone?.trim()) },
      { label: "Job title", done: Boolean(resumeData.jobTitle?.trim()) },
      { label: "Summary", done: Boolean(resumeData.summary?.trim()) },
      { label: "Experience", done: resumeData.experience.length > 0 },
      { label: "Education", done: resumeData.education.length > 0 },
      { label: "Skills", done: resumeData.skills.length > 0 },
      { label: "Projects", done: resumeData.projects.length > 0 },
      { label: "Certifications", done: resumeData.certifications.length > 0 },
    ];

    const complete = checks.filter((check) => check.done).length;

    return {
      checks,
      complete,
      total: checks.length,
      percent: Math.round((complete / checks.length) * 100),
    };
  }, [resumeData]);

  // ==========================
  // Save / Update Resume
  // ==========================
  const handleSave = async () => {
    if (saving) return;

    const fullName = resumeData.personalInfo?.fullName?.trim();
    const email = resumeData.personalInfo?.email?.trim();

    if (!fullName) {
      toast.error("Please enter your full name.");
      return;
    }

    if (!email) {
      toast.error("Please enter your email address.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    try {
      setSaving(true);

      let result;

      if (!resumeId) {
        result = await createResume(resumeData);

        if (result.success && result.resume?._id) {
          setResumeId(result.resume._id);
          toast.success("Resume created successfully!");
        } else {
          toast.error(result.message || "Failed to create resume.");
        }

        return;
      }

      result = await updateResume(resumeId, resumeData);

      if (result.success) {
        toast.success("Resume updated successfully!");
      } else {
        toast.error(result.message || "Failed to update resume.");
      }
    } catch (error) {
      console.error("Resume Save Error:", error);

      toast.error(
        resumeId ? "Failed to update resume." : "Failed to save resume."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================
  // Download PDF
  // ==========================
  const handleDownload = async () => {
    if (!resumeId) {
      toast.error("Please save the resume first.");
      return;
    }

    if (downloading) return;

    try {
      setDownloading(true);
      await downloadResume(resumeId);
      toast.success("Resume downloaded successfully!");
    } catch (error) {
      console.error("Resume Download Error:", error);
      toast.error("Failed to download resume.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ModuleShell module="resume" className="space-y-6 text-ink">
      <PageHeader
        eyebrow="Career studio"
        icon={FileBadge2}
        title="Build a resume that gets read"
        description="Structured sections, ATS feedback, and a live preview — everything updates as you type."
        actions={
          <>
            <LanguageSelect id="resume-language" />
            <Button
              plain
              variant="module"
              type="button"
              onClick={handleSave}
              disabled={saving}
              loading={saving}
              leftIcon={<Save size={16} />}
            >
              {saving ? "Saving…" : resumeId ? "Update resume" : "Save resume"}
            </Button>

            <Button
              plain
              variant="secondary"
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              leftIcon={<FileDown size={16} />}
            >
              {downloading ? "Downloading…" : "Download PDF"}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Editor */}
        <div className="module-surface overflow-hidden">
          <div className="border-b border-line px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="resume-title"
                  className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint"
                >
                  Resume name
                </label>
                <input
                  id="resume-title"
                  type="text"
                  value={resumeData.title}
                  onChange={(e) =>
                    setResumeData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="mt-0.5 w-full border-0 bg-transparent p-0 text-lg font-semibold text-ink outline-none placeholder:text-faint"
                  placeholder="Untitled Resume"
                />
              </div>

              <span className="module-chip rounded-full px-2.5 py-1 text-[11px] font-semibold">
                {TEMPLATE_NAMES[resumeData.template] || "Modern"} template
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Resume editor sections"
              className="mt-3 flex flex-wrap gap-1"
            >
              {TABS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--module)] ${
                      active
                        ? "module-chip"
                        : "text-muted hover:bg-surface-2 hover:text-ink"
                    }`}
                  >
                    <Icon size={14} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {tab === "profile" && (
              <div className="space-y-6">
                <PersonalInfo
                  resumeData={resumeData}
                  setResumeData={setResumeData}
                />
                <div className="module-divider h-px" />
                <SummarySection
                  resumeData={resumeData}
                  setResumeData={setResumeData}
                />
              </div>
            )}

            {tab === "experience" && (
              <div className="space-y-6">
                <ExperienceSection
                  resumeData={resumeData}
                  setResumeData={setResumeData}
                />
                <div className="module-divider h-px" />
                <EducationSection
                  resumeData={resumeData}
                  setResumeData={setResumeData}
                />
              </div>
            )}

            {tab === "skills" && (
              <div className="space-y-6">
                <SkillsSection
                  resumeData={resumeData}
                  setResumeData={setResumeData}
                />
                <div className="module-divider h-px" />
                <ProjectsSection
                  resumeData={resumeData}
                  setResumeData={setResumeData}
                />
                <div className="module-divider h-px" />
                <CertificationsSection
                  resumeData={resumeData}
                  setResumeData={setResumeData}
                />
              </div>
            )}

            {tab === "design" && (
              <TemplateSelector
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            )}

            {tab === "review" && (
              <ATSReview resumeData={resumeData} embedded />
            )}

            {tab === "letter" && (
              <CoverLetterSection resumeData={resumeData} embedded />
            )}
          </div>
        </div>

        {/* Preview + readiness */}
        <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Panel
            title="Readiness"
            description={`${readiness.complete} of ${readiness.total} areas complete`}
            actions={
              <span className="module-text text-sm font-bold">
                {readiness.percent}%
              </span>
            }
          >
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="module-btn h-full rounded-full transition-[width] duration-500"
                style={{ width: `${readiness.percent}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {readiness.checks.map((check) => (
                <div
                  key={check.label}
                  className={`flex items-center gap-1.5 text-xs ${
                    check.done ? "text-muted" : "text-faint"
                  }`}
                >
                  {check.done ? (
                    <CheckCircle2
                      size={13}
                      className="shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle size={13} className="shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{check.label}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            title="Live preview"
            description="Exactly what export will render."
            actions={
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-faint">
                {TEMPLATE_NAMES[resumeData.template] || "Modern"}
              </span>
            }
            bodyClassName="mt-4 max-h-[calc(100dvh-22rem)] overflow-y-auto rounded-xl bg-slate-300/5 p-2.5 sm:p-3"
          >
            <ResumeTemplatePreview resumeData={resumeData} showHeading={false} />
          </Panel>

          <p className="px-1 text-xs leading-5 text-faint">
            <span className="module-text font-medium">Tip:</span> save once to
            enable PDF download. You can keep editing and update the same resume
            afterwards.
          </p>
        </div>
      </div>
    </ModuleShell>
  );
}
