import express from "express";

import {
  requestRegistrationOtp,
  resendRegistrationOtp,
  verifyPhoneOtp,
  verifyRegistrationOtp,
} from "../controllers/otpAuth.controller.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";
import { deliveryStatus } from "../services/otpDelivery.service.js";

const router = express.Router();

const MINUTE = 60 * 1000;

// Public capability check: lets the UI use OTP registration only when a
// provider is configured (no secrets, no account information).
router.get("/status", (req, res) => {
  const { email, sms } = deliveryStatus();
  res.status(200).json({ success: true, email, sms });
});

router.post(
  "/register/request",
  rateLimit(10, 15 * MINUTE, "otp-register-request"),
  requestRegistrationOtp
);
router.post(
  "/register/resend",
  rateLimit(5, 15 * MINUTE, "otp-register-resend"),
  resendRegistrationOtp
);
router.post(
  "/register/verify",
  rateLimit(20, 15 * MINUTE, "otp-register-verify"),
  verifyRegistrationOtp
);
router.post(
  "/register/verify-phone",
  rateLimit(20, 15 * MINUTE, "otp-register-verify-phone"),
  verifyPhoneOtp
);

export default router;
