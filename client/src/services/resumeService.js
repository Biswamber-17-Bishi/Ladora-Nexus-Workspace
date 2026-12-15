import BASE_URL from "./api";
import { getOutputLanguage } from "../lib/outputLanguage";

const getToken = () => localStorage.getItem("token");

// ==========================
// Create Resume
// ==========================
export const createResume = async (resumeData) => {
  const response = await fetch(`${BASE_URL}/resume`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(resumeData),
  });

  return await response.json();
};

// ==========================
// Get All Resumes
// ==========================
export const getAllResumes = async () => {
  const response = await fetch(`${BASE_URL}/resume`, {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  return await response.json();
};

// ==========================
// Get Single Resume
// ==========================
export const getResume = async (id) => {
  const response = await fetch(`${BASE_URL}/resume/${id}`, {
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  return await response.json();
};

// ==========================
// Update Resume
// ==========================
export const updateResume = async (id, resumeData) => {
  const response = await fetch(`${BASE_URL}/resume/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(resumeData),
  });

  return await response.json();
};

// ==========================
// Delete Resume
// ==========================
export const deleteResume = async (id) => {
  const response = await fetch(`${BASE_URL}/resume/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  return await response.json();
};

// ==========================
// Download Resume PDF
// ==========================
export const downloadResume = async (id) => {
  const response = await fetch(`${BASE_URL}/resume/download/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to download resume.");
  }

  const blob = await response.blob();

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "Resume.pdf";

  document.body.appendChild(link);

  link.click();

  document.body.removeChild(link);

  window.URL.revokeObjectURL(url);
};

// ==========================
// Generate AI Resume Summary
// ==========================
export const generateAISummary = async ({
  jobTitle,
  experience,
  skills,
}) => {
  const response = await fetch(`${BASE_URL}/resume/ai/summary`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      jobTitle,
      experience,
      skills,
      language: getOutputLanguage(),
    }),
  });

  return await response.json();
};

// ==========================
// Generate AI Experience
// ==========================
export const generateAIExperience = async ({
  company,
  role,
  duration,
}) => {
  const response = await fetch(`${BASE_URL}/resume/ai/experience`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      company,
      role,
      duration,
      language: getOutputLanguage(),
    }),
  });

  return await response.json();
};

// ==========================
// Generate AI Skills
// ==========================
export const generateAISkills = async ({
  jobTitle,
  summary,
}) => {
  const response = await fetch(`${BASE_URL}/resume/ai/skills`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      jobTitle,
      summary,
      language: getOutputLanguage(),
    }),
  });

  return await response.json();
};

// ==========================
// Generate AI Project Description
// ==========================
export const generateAIProject = async ({
  title,
  technologies,
}) => {
  const response = await fetch(`${BASE_URL}/resume/ai/project`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      title,
      technologies,
      language: getOutputLanguage(),
    }),
  });

  return await response.json();
};

// ==========================
// ATS Resume Analyzer
// ==========================
export const analyzeResume = async (resumeData) => {
  const response = await fetch(`${BASE_URL}/resume/ai/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      ...resumeData,
      language: getOutputLanguage(),
    }),
  });

  return await response.json();
};
// ==========================
// AI Cover Letter Generator
// ==========================
export const generateCoverLetter = async ({
  company,
  jobTitle,
  jobDescription,
  resume,
}) => {
  const response = await fetch(`${BASE_URL}/resume/ai/cover-letter`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      company,
      jobTitle,
      jobDescription,
      resume,
      language: getOutputLanguage(),
    }),
  });

  return await response.json();
};