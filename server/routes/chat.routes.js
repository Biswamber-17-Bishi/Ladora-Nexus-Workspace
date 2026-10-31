import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";

import {
  createChat,
  getChats,
  getChat,
  updateChat,
  branchChat,
  deleteChat,
  sendMessage,
  editMessage,
  regenerateMessage,
  deleteMessage,
  setFeedback,
  getChatSettings,
  updateChatSettings,
} from "../controllers/chat.controller.js";
import {
  requireOwnChat,
  uploadAttachment,
  serveAttachment,
} from "../controllers/chatAttachment.controller.js";
import { uploadChatFile } from "../middleware/chatAttachment.middleware.js";
import { getToolsStatus } from "../services/tools.service.js";

const router = express.Router();

// All chat routes require authentication
router.use(authMiddleware);

// Rate limits (per user): generation is the expensive path (AI cost)
const generationLimit = rateLimit(15, 60_000, "chat:generate"); // 15 generations/min
const writeLimit = rateLimit(30, 60_000, "chat:write"); // 30 writes/min
const readLimit = rateLimit(120, 60_000, "chat:read"); // 120 reads/min

/**
 * Tool availability status (honest capabilities incl. missing-service docs)
 */
router.get("/tools/status", readLimit, async (req, res) => {
  try {
    return res.json(await getToolsStatus());
  } catch {
    return res.status(500).json({ success: false, message: "Failed to read tool status." });
  }
});

/**
 * Personalization settings (must be registered before /:id)
 */
router.get("/settings", readLimit, getChatSettings);
router.put("/settings", writeLimit, updateChatSettings);

/**
 * Create new chat (body: { temporary?: boolean })
 */
router.post("/new", writeLimit, createChat);

/**
 * List / search chats  (?q=&filter=all|pinned|archived&limit=)
 */
router.get("/", readLimit, getChats);

/**
 * Get single chat
 */
router.get("/:id", readLimit, getChat);

/**
 * Update chat: rename / pin / archive
 */
router.patch("/:id", writeLimit, updateChat);

/**
 * Branch chat (duplicate up to a message for alternative exploration)
 */
router.post("/:id/branch", writeLimit, branchChat);

/**
 * Delete chat (also cleans up stored attachments)
 */
router.delete("/:id", writeLimit, deleteChat);

/**
 * Upload an attachment (multipart field "file", max 10 MB).
 * Ownership is checked BEFORE multer writes anything to disk.
 */
router.post("/:id/attachments", rateLimit(60, 3_600_000, "chat:attach"), requireOwnChat, uploadChatFile, uploadAttachment);

/**
 * Authenticated attachment download (never publicly exposed)
 */
router.get("/:id/files/:name", readLimit, requireOwnChat, serveAttachment);

/**
 * Send message  (?stream=1 -> NDJSON streaming, otherwise classic JSON)
 */
router.post("/:id/message", generationLimit, sendMessage);

/**
 * Edit a user message (truncates after it and regenerates)
 */
router.post("/:id/messages/:msgId/edit", generationLimit, editMessage);

/**
 * Regenerate / retry the latest assistant message
 */
router.post("/:id/messages/:msgId/regenerate", generationLimit, regenerateMessage);

/**
 * Delete an individual message
 */
router.delete("/:id/messages/:msgId", writeLimit, deleteMessage);

/**
 * Feedback on a message (up | down | null)
 */
router.post("/:id/messages/:msgId/feedback", writeLimit, setFeedback);

export default router;
