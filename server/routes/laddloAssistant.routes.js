import express from "express";

import optionalAuth from "../middleware/optionalAuth.middleware.js";
import { uploadAssistantImage } from "../middleware/laddloAssistant.middleware.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";
import { guide } from "../controllers/laddloAssistant.controller.js";

const router = express.Router();

// Keep Gemini spend bounded. Signed-in users get a larger budget than guests;
// the limiter is keyed by Mongo user id or IP (see rateLimit.middleware.js).
const userLimit = rateLimit(30, 60_000, "laddlo-guide-user");
const guestLimit = rateLimit(8, 60_000, "laddlo-guide-guest");

router.use(optionalAuth);

router.post(
  "/",
  (req, res, next) => (req.user ? userLimit : guestLimit)(req, res, next),
  uploadAssistantImage,
  guide
);

export default router;
