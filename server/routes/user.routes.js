import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import {
  changePassword,
  disableMfa,
  enableMfa,
  getAuditLog,
  getMfaStatus,
  getPrivacyCode,
  getProfile,
  logoutAllSessions,
  regenerateMfaRecoveryCodes,
  regeneratePrivacyCode,
  setupMfa,
  updateProfile,
} from "../controllers/user.controller.js";
import {
  deleteOtherSessions,
  deleteSession,
  getSessions,
} from "../controllers/session.controller.js";

const router = express.Router();

router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, updateProfile);

router.post("/password", authMiddleware, changePassword);
router.post("/logout-all", authMiddleware, logoutAllSessions);
router.get("/audit-log", authMiddleware, getAuditLog);

// Device/session management
router.get("/sessions", authMiddleware, getSessions);
router.delete("/sessions/:sessionId", authMiddleware, deleteSession);
router.post("/sessions/revoke-others", authMiddleware, deleteOtherSessions);

// Ladora Privacy Code (owner only)
router.get("/privacy-code", authMiddleware, getPrivacyCode);
router.post("/privacy-code/regenerate", authMiddleware, regeneratePrivacyCode);

// Two-factor authentication
router.get("/mfa", authMiddleware, getMfaStatus);
router.post("/mfa/setup", authMiddleware, setupMfa);
router.post("/mfa/enable", authMiddleware, enableMfa);
router.post("/mfa/disable", authMiddleware, disableMfa);
router.post("/mfa/recovery-codes", authMiddleware, regenerateMfaRecoveryCodes);

export default router;
