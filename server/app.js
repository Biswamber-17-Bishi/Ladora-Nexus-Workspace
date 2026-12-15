import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import otpAuthRoutes from "./routes/otpAuth.routes.js";
import userRoutes from "./routes/user.routes.js";
import billingRoutes from "./routes/billing.routes.js";
import adminRoutes from "./routes/admin.routes.js";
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
import requireEntitlement from "./middleware/entitlement.middleware.js";
import laddloRoutes from "./routes/laddlo.routes.js";
import laddloAssistantRoutes from "./routes/laddloAssistant.routes.js";

// Payment gateway webhooks (signature-verified, raw body)
import paymentWebhookRoutes from "./routes/paymentWebhook.routes.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));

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

// Gateway webhooks need the raw body for signature verification, so they are
// mounted before the JSON parser.
app.use(
  "/api/billing/webhook",
  express.raw({ type: "*/*" }),
  paymentWebhookRoutes
);

app.use(express.json());
app.use(cookieParser());

// =======================
// Static Files
// =======================
app.use("/uploads", express.static("uploads"));

// =======================
// API Routes
// =======================
// OTP-verified registration (additive; mounted before the classic auth routes).
app.use("/api/auth/otp", otpAuthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/admin", adminRoutes);
// Module APIs sit behind the entitlement gate. It is a no-op unless
// SUBSCRIPTION_ENFORCEMENT is enabled (see entitlement.middleware.js).
app.use("/api/chat", requireEntitlement, chatRoutes);
app.use("/api/pdf", requireEntitlement, pdfRoutes);
app.use("/api/translator", requireEntitlement, translatorRoutes);
app.use("/api/image", requireEntitlement, imageRoutes);

// =======================
// Email AI Routes
// =======================
app.use("/api/email", requireEntitlement, emailAIRoutes);

// =======================
// Voice Assistant Routes
// =======================
app.use("/api/voice", requireEntitlement, voiceRoutes);

// =======================
// Laddlo global guide (public on landing, optional auth on dashboard)
// =======================
app.use("/api/laddlo/assistant", laddloAssistantRoutes);

// =======================
// Data Cleaning gateway (authenticated, Express → FastAPI)
// =======================
app.use("/api/laddlo", requireEntitlement, laddloRoutes);

// =======================
// Resume Routes
// Specific routes first
// =======================

// Resume AI Routes
app.use("/api/resume/ai", requireEntitlement, resumeAIRoutes);

// Resume Template Routes
app.use("/api/resume/templates", requireEntitlement, resumeTemplateRoutes);

// Resume Preview Routes
app.use("/api/resume/preview", requireEntitlement, resumePreviewRoutes);

// Resume Download Routes
app.use("/api/resume/download", requireEntitlement, resumeDownloadRoutes);

// General Resume Routes
app.use("/api/resume", requireEntitlement, resumeRoutes);

// =======================
// Client (production build)
// Served only when client/dist exists, so the dev setup is unchanged.
// =======================
const clientDist = path.resolve(HERE, "../client/dist");
const clientIndex = path.join(clientDist, "index.html");

if (fs.existsSync(clientIndex)) {
  app.use(express.static(clientDist, { maxAge: "1h", index: false }));

  // SPA fallback for non-API routes. A plain request for "/" (health checks,
  // tools) still falls through to the JSON root route below.
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res, next) => {
    const wantsHtml = String(req.headers.accept || "").includes("text/html");
    if (req.path === "/" && !wantsHtml) return next();
    return res.sendFile(clientIndex);
  });
}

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