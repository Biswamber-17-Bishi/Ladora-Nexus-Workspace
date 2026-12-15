import { generateVoiceResponse } from "../services/voiceAI.service.js";

/**
 * Generate Voice Assistant Response
 */
export const generateVoiceResponseController = async (req, res) => {
  try {
    const {
      message,
      conversation = [],
      language,
    } = req.body;

    // ==========================
    // Validate Message
    // ==========================
    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required.",
      });
    }

    // ==========================
    // Validate Conversation
    // ==========================
    if (!Array.isArray(conversation)) {
      return res.status(400).json({
        success: false,
        message: "Conversation must be an array.",
      });
    }

    // ==========================
    // Generate AI Response
    // ==========================
    const reply = await generateVoiceResponse({
      message,
      conversation,
      language,
    });

    return res.status(200).json({
      success: true,
      message: "Voice response generated successfully.",
      reply,
    });
  } catch (error) {
    console.error(
      "Voice Assistant Controller Error:",
      error
    );

    // Temporary Gemini overload
    if (error.status === 503) {
      return res.status(503).json({
        success: false,
        message:
          "AI service is currently busy. Please try again shortly.",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to generate voice assistant response.",
    });
  }
};