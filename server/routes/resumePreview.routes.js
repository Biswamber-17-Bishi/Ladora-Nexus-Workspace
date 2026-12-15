import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";

import {
  getResumePreviewController,
} from "../controllers/resumePreview.controller.js";

const router = express.Router();

// All preview routes require authentication
router.use(authMiddleware);

// GET /api/resume/preview/:id
router.get("/:id", getResumePreviewController);

export default router;