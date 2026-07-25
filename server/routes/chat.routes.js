import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  createChat,
  getChats,
  getChat,
  sendMessage,
  deleteChat,
} from "../controllers/chat.controller.js";

const router = express.Router();

/**
 * Create new chat
 */
router.post("/new", authMiddleware, createChat);

/**
 * Get all chats
 */
router.get("/", authMiddleware, getChats);

/**
 * Get single chat
 */
router.get("/:id", authMiddleware, getChat);

/**
 * Send message
 */
router.post("/:id/message", authMiddleware, sendMessage);

/**
 * Delete chat
 */
router.delete("/:id", authMiddleware, deleteChat);

export default router;