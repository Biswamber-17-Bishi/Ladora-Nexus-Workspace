import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  generateEmailController,
} from "../controllers/emailAI.controller.js";

const router = express.Router();

// Protect all Email AI routes
router.use(authMiddleware);

// ===============================
// Generate AI Email
// POST /api/email/generate
// ===============================
router.post("/generate", generateEmailController);

export default router;