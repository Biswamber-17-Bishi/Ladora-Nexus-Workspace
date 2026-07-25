import { useState } from "react";
import toast, { Toaster } from "react-hot-toast";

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

import {
  createResume,
  updateResume,
  downloadResume,
} from "../../services/resumeService";

export default function ResumeBuilder() {
  const [resumeId, setResumeId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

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

  // ==========================
  // Save / Update Resume
  // ==========================
  const handleSave = async () => {
  if (saving) return;

  // ==========================
  // Required Field Validation
  // ==========================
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

    // First save -> Create new resume
    if (!resumeId) {
      result = await createResume(resumeData);

      if (result.success && result.resume?._id) {
        setResumeId(result.resume._id);

        toast.success("Resume created successfully!");
      } else {
        toast.error(
          result.message || "Failed to create resume."
        );
      }

      return;
    }

    // Resume already exists -> Update it
    result = await updateResume(resumeId, resumeData);

    if (result.success) {
      toast.success("Resume updated successfully!");
    } else {
      toast.error(
        result.message || "Failed to update resume."
      );
    }
  } catch (error) {
    console.error("Resume Save Error:", error);

    toast.error(
      resumeId
        ? "Failed to update resume."
        : "Failed to save resume."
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
    <>
      <Toaster position="top-right" />

      <div className="space-y-6">

        {/* Header */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
          <h1 className="text-4xl font-bold text-white">
            AI Resume Builder
          </h1>

          <p className="mt-3 text-slate-400">
            Create ATS-friendly professional resumes with AI assistance.
          </p>

          <div className="mt-6 flex gap-4">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "💾 Saving..."
                : resumeId
                  ? "💾 Update Resume"
                  : "💾 Save Resume"}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="rounded-xl bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloading
                ? "📄 Downloading..."
                : "📄 Download PDF"}
            </button>
          </div>
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-12 gap-6">

          {/* Left Panel */}
          <div className="col-span-4 space-y-6">

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <TemplateSelector
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <PersonalInfo
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <SummarySection
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <EducationSection
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <ExperienceSection
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <SkillsSection
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <ProjectsSection
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <CertificationsSection
                resumeData={resumeData}
                setResumeData={setResumeData}
              />
            </div>

          </div>

          {/* Right Panel */}
          <div className="col-span-8 space-y-6">

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <ResumeTemplatePreview
                resumeData={resumeData}
              />
            </div>

            <ATSReview
              resumeData={resumeData}
            />

            <CoverLetterSection
              resumeData={resumeData}
            />

          </div>

        </div>

      </div>
    </>
  );
}