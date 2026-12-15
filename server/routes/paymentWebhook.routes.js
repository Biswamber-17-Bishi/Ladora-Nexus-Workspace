import express from "express";

import { handlePaymentWebhook } from "../controllers/billing.controller.js";

const router = express.Router();

// Mounted with express.raw() in app.js so the signature can be verified
// against the exact bytes the gateway sent.
router.post("/razorpay", handlePaymentWebhook);

export default router;
