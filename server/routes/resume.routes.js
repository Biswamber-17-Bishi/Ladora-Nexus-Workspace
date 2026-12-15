import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  createResumeController,
  getAllResumesController,
  getResumeController,
  updateResumeController,
  deleteResumeController,
} from "../controllers/resume.controller.js";

const router = express.Router();

// All resume routes require authentication
router.use(authMiddleware);

// Create Resume
router.post("/", createResumeController);

// Get All Resumes
router.get("/", getAllResumesController);

// Get Single Resume
router.get("/:id", getResumeController);

// Update Resume
router.put("/:id", updateResumeController);

// Delete Resume
router.delete("/:id", deleteResumeController);

export default router;