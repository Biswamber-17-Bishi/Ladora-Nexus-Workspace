import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";

import {
  generate,
  history,
  remove,
} from "../controllers/image.controller.js";

const router = express.Router();

/**
 * Generate Image
 * POST /api/image/generate
 */
router.post("/generate", authMiddleware, generate);

/**
 * Get User Image History
 * GET /api/image/history
 */
router.get("/history", authMiddleware, history);

/**
 * Delete Image
 * DELETE /api/image/:id
 */
router.delete("/:id", authMiddleware, remove);

export default router;