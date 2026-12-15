import express from "express";

import {
  forgotPassword,
  login,
  logout,
  register,
  resetPassword,
  verifyLoginOtp,
} from "../controllers/auth.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";

const router = express.Router();

const MINUTE = 60 * 1000;

router.post("/register", rateLimit(10, 15 * MINUTE, "auth-register"), register);
router.post("/login", rateLimit(10, 15 * MINUTE, "auth-login"), login);
router.post(
  "/login/verify-otp",
  rateLimit(10, 15 * MINUTE, "auth-login-risk-otp"),
  verifyLoginOtp
);
router.post(
  "/forgot-password",
  rateLimit(5, 60 * MINUTE, "auth-forgot-password"),
  forgotPassword
);
router.post(
  "/reset-password",
  rateLimit(10, 60 * MINUTE, "auth-reset-password"),
  resetPassword
);
router.post("/logout", authMiddleware, logout);

export default router;
