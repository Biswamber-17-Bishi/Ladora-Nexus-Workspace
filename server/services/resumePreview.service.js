import Resume from "../models/Resume.js";

export const getResumePreview = async (resumeId, userId) => {
  const resume = await Resume.findOne({
    _id: resumeId,
    user: userId,
  }).lean();

  if (!resume) {
    throw new Error("Resume not found.");
  }

  return {
    id: resume._id,
    template: resume.template,

    personalInfo: resume.personalInfo,

    summary: resume.summary,

    education: resume.education,

    experience: resume.experience,

    skills: resume.skills,

    projects: resume.projects,

    certifications: resume.certifications,
  };
};