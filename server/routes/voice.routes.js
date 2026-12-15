import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";

import {
  generateVoiceResponseController,
} from "../controllers/voice.controller.js";

const router = express.Router();

// Protect all Voice Assistant routes
router.use(authMiddleware);

// ===============================
// Generate Voice Assistant Reply
// ===============================
router.post("/message", generateVoiceResponseController);

export default router;