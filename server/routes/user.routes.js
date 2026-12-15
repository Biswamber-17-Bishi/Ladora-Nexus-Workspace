import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import {
  changePassword,
  getAuditLog,
  getProfile,
  logoutAllSessions,
  updateProfile,
} from "../controllers/user.controller.js";

const router = express.Router();

router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, updateProfile);

router.post("/password", authMiddleware, changePassword);
router.post("/logout-all", authMiddleware, logoutAllSessions);
router.get("/audit-log", authMiddleware, getAuditLog);

export default router;
