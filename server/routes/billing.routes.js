import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";
import {
  cancelSubscription,
  checkout,
  confirmPayment,
  downloadReceipt,
  getEntitlement,
  getPaymentHistory,
  getPlans,
  getSubscription,
  refundPayment,
} from "../controllers/billing.controller.js";

const router = express.Router();

// Public catalog so pricing can render before login.
router.get("/plans", getPlans);

router.get("/subscription", authMiddleware, getSubscription);
router.get("/entitlement", authMiddleware, getEntitlement);
router.get("/payments", authMiddleware, getPaymentHistory);
router.post(
  "/checkout",
  authMiddleware,
  rateLimit(10, 60 * 1000, "billing-checkout"),
  checkout
);
router.post(
  "/confirm",
  authMiddleware,
  rateLimit(20, 60 * 1000, "billing-confirm"),
  confirmPayment
);
router.post("/cancel", authMiddleware, cancelSubscription);

// Owner-only receipt and admin-only refunds.
router.get("/payments/:paymentId/receipt", authMiddleware, downloadReceipt);
router.post(
  "/payments/:paymentId/refund",
  authMiddleware,
  requireRole("admin"),
  refundPayment
);

export default router;
