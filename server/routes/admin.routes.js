import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  getOverview,
  listPayments,
  listSecurityEvents,
  listSubscriptions,
  listUsers,
  verifyAuditIntegrity,
} from "../controllers/admin.controller.js";

const router = express.Router();

// Every admin endpoint is authenticated AND role-checked.
router.use(authMiddleware, requireRole("admin"));

router.get("/overview", getOverview);
router.get("/users", listUsers);
router.get("/subscriptions", listSubscriptions);
router.get("/payments", listPayments);
router.get("/security-events", listSecurityEvents);
router.get("/users/:userId/audit-integrity", verifyAuditIntegrity);

export default router;
