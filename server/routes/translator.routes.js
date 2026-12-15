import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  translate,
  getTranslationHistory,
  deleteTranslation,
} from "../controllers/translator.controller.js";

const router = express.Router();

// Translate Text
router.post("/translate", authMiddleware, translate);

// Translation History
router.get("/history", authMiddleware, getTranslationHistory);

// Delete Translation
router.delete("/:id", authMiddleware, deleteTranslation);

export default router;