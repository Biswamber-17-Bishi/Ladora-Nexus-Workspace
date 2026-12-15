import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";

import {
  generateResumeSummaryController,
} from "../controllers/resumeAI.controller.js";

import {
  generateExperienceController,
} from "../controllers/experienceAI.controller.js";

import {
  generateSkillsController,
} from "../controllers/skillsAI.controller.js";

import {
  generateProjectController,
} from "../controllers/projectAI.controller.js";

import {
  analyzeResumeController,
} from "../controllers/atsAI.controller.js";

import {
  generateCoverLetterController,
} from "../controllers/coverLetterAI.controller.js";

const router = express.Router();

// Protect all AI Resume routes
router.use(authMiddleware);

// ===============================
// AI Resume Summary
// ===============================
router.post("/summary", generateResumeSummaryController);

// ===============================
// AI Experience Generator
// ===============================
router.post("/experience", generateExperienceController);

// ===============================
// AI Skills Generator
// ===============================
router.post("/skills", generateSkillsController);

// ===============================
// AI Project Description Generator
// ===============================
router.post("/project", generateProjectController);

// ===============================
// ATS Resume Analyzer
// ===============================
router.post("/analyze", analyzeResumeController);

// ===============================
// AI Cover Letter Generator
// ===============================
router.post("/cover-letter", generateCoverLetterController);

export default router;