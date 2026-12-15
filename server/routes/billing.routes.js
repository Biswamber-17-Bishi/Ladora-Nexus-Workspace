import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";
import {
  cancelSubscription,
  checkout,
  confirmPayment,
  getPaymentHistory,
  getPlans,
  getSubscription,
} from "../controllers/billing.controller.js";

const router = express.Router();

// Public catalog so pricing can render before login.
router.get("/plans", getPlans);

router.get("/subscription", authMiddleware, getSubscription);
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

export default router;
