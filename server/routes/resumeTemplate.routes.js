import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  getResumeTemplatesController,
} from "../controllers/resumeTemplate.controller.js";

const router = express.Router();

// Protect all template routes
router.use(authMiddleware);

// GET /api/resume/templates
router.get("/", getResumeTemplatesController);

export default router;