import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import { downloadResumeController } from "../controllers/resumeDownload.controller.js";

const router = express.Router();

// Protect all routes
router.use(authMiddleware);

// Download Resume PDF
router.get("/:id", downloadResumeController);

export default router;