import Chat from "../models/Chat.js";
import { generateResponse } from "../services/gemini.service.js";

/**
 * Create a new chat
 */
export const createChat = async (req, res) => {
  try {
    const chat = await Chat.create({
      user: req.user.id,
      title: "New Chat",
      messages: [],
    });

    return res.status(201).json({
      success: true,
      chat,
    });
  } catch (error) {
    console.error("Create Chat Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create chat.",
    });
  }
};

/**
 * Get all chats
 */
export const getChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      user: req.user.id,
    }).sort({
      updatedAt: -1,
    });

    return res.json({
      success: true,
      chats,
    });
  } catch (error) {
    console.error("Get Chats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch chats.",
    });
  }
};

/**
 * Get single chat
 */
export const getChat = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found.",
      });
    }

    return res.json({
      success: true,
      chat,
    });
  } catch (error) {
    console.error("Get Chat Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch chat.",
    });
  }
};

/**
 * Send message to Gemini
 */
export const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required.",
      });
    }

    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found.",
      });
    }

    // Save user message
    chat.messages.push({
      role: "user",
      text: message,
    });

    // Generate AI reply
    const reply = await generateResponse(chat.messages);

    // Save AI reply
    chat.messages.push({
      role: "assistant",
      text: reply,
    });

    // Rename first chat automatically
    if (chat.title === "New Chat") {
      chat.title =
        message.length > 40
          ? message.substring(0, 40) + "..."
          : message;
    }

    await chat.save();

    return res.json({
      success: true,
      reply,
      chat,
    });
  } catch (error) {
    console.error("Send Message Error:", error);

    // Gemini temporary overload
    if (error.status === 503) {
      return res.status(503).json({
        success: false,
        message:
          "Gemini AI is currently busy. Please try again in a few seconds.",
      });
    }

    // Gemini API key missing
    if (
      error.message &&
      error.message.includes("GEMINI_API_KEY")
    ) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is missing.",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to send message.",
    });
  }
};

/**
 * Delete chat
 */
export const deleteChat = async (req, res) => {
  try {
    const chat = await Chat.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found.",
      });
    }

    return res.json({
      success: true,
      message: "Chat deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Chat Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete chat.",
    });
  }
};