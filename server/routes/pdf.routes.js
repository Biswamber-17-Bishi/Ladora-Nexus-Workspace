import express from "express";
import upload from "../middleware/upload.middleware.js";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  uploadPDF,
  getAllPDFs,
  getPDFById,
  getPDFSummary,
  getPDFNotes,
  getPDFMCQs,
  getPDFInterviewQuestions,
  getPDFFlashcards,
  chatPDF,
  deletePDF,
} from "../controllers/pdf.controller.js";

const router = express.Router();

// =======================
// Protected Routes
// =======================
router.use(authMiddleware);

// =======================
// PDF Management
// =======================

// Upload PDF
router.post("/upload", upload.single("pdf"), uploadPDF);

// Get all PDFs
router.get("/", getAllPDFs);

// Get single PDF
router.get("/:id", getPDFById);

// Delete PDF
router.delete("/:id", deletePDF);

// =======================
// AI Study Toolkit
// =======================

// AI Summary
router.get("/:id/summary", getPDFSummary);

// Study Notes
router.get("/:id/notes", getPDFNotes);

// MCQs
router.get("/:id/mcqs", getPDFMCQs);

// Interview Questions
router.get("/:id/interview", getPDFInterviewQuestions);

// Flashcards
router.get("/:id/flashcards", getPDFFlashcards);

// Chat with PDF
router.post("/:id/chat", chatPDF);

export default router;