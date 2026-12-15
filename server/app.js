import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import billingRoutes from "./routes/billing.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import pdfRoutes from "./routes/pdf.routes.js";
import translatorRoutes from "./routes/translator.routes.js";
import imageRoutes from "./routes/image.routes.js";

import resumeRoutes from "./routes/resume.routes.js";
import resumeAIRoutes from "./routes/resumeAI.routes.js";
import resumeTemplateRoutes from "./routes/resumeTemplate.routes.js";
import resumePreviewRoutes from "./routes/resumePreview.routes.js";
import resumeDownloadRoutes from "./routes/resumeDownload.routes.js";

// Email AI Routes
import emailAIRoutes from "./routes/emailAI.routes.js";

// Voice Assistant Routes
import voiceRoutes from "./routes/voice.routes.js";

// Data Cleaning workspace gateway (authenticated, Express → FastAPI)
import laddloRoutes from "./routes/laddlo.routes.js";
import laddloAssistantRoutes from "./routes/laddloAssistant.routes.js";

const app = express();

// =======================
// Middlewares
// =======================
app.use(cors());

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: false,
  })
);

app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

// =======================
// Static Files
// =======================
app.use("/uploads", express.static("uploads"));

// =======================
// API Routes
// =======================
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/pdf", pdfRoutes);
app.use("/api/translator", translatorRoutes);
app.use("/api/image", imageRoutes);

// =======================
// Email AI Routes
// =======================
app.use("/api/email", emailAIRoutes);

// =======================
// Voice Assistant Routes
// =======================
app.use("/api/voice", voiceRoutes);

// =======================
// Laddlo global guide (public on landing, optional auth on dashboard)
// =======================
app.use("/api/laddlo/assistant", laddloAssistantRoutes);

// =======================
// Data Cleaning gateway (authenticated, Express → FastAPI)
// =======================
app.use("/api/laddlo", laddloRoutes);

// =======================
// Resume Routes
// Specific routes first
// =======================

// Resume AI Routes
app.use("/api/resume/ai", resumeAIRoutes);

// Resume Template Routes
app.use("/api/resume/templates", resumeTemplateRoutes);

// Resume Preview Routes
app.use("/api/resume/preview", resumePreviewRoutes);

// Resume Download Routes
app.use("/api/resume/download", resumeDownloadRoutes);

// General Resume Routes
app.use("/api/resume", resumeRoutes);

// =======================
// Root Route
// =======================
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    application: "Ladora Nexus",
    message: "Backend API is running successfully 🚀",
    version: "1.0.0",
  });
});

// =======================
// 404 Route
// =======================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route Not Found",
  });
});

// =======================
// Global Error Handler
// Keeps error responses JSON-shaped and hides internal details.
// =======================
app.use((err, req, res, next) => {
  // Multer file-upload errors (bad type, size limit, etc.)
  if (
    err.name === "MulterError" ||
    err.message === "Only PDF files are allowed." ||
    err.message === "Only image files are allowed."
  ) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  // Invalid MongoDB ObjectId in route params
  if (err.name === "CastError" && err.kind === "ObjectId") {
    return res.status(404).json({
      success: false,
      message: "Resource not found.",
    });
  }

  console.error("Unhandled error:", err);

  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

export default app;