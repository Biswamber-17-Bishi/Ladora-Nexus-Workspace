import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import imageUpload from "../middleware/imageUpload.middleware.js";

import {
  generate,
  edit,
  history,
  remove,
} from "../controllers/image.controller.js";

const router = express.Router();

/**
 * Generate Image (text-to-image)
 * POST /api/image/generate
 */
router.post("/generate", authMiddleware, generate);

/**
 * Image-to-Image (reference image + prompt)
 * POST /api/image/edit   (multipart/form-data, field: image)
 */
router.post("/edit", authMiddleware, imageUpload.single("image"), edit);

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