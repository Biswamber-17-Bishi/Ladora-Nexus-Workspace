import { generateResponse } from "./gemini.service.js";

/**
 * Generate AI response for Voice Assistant
 */
export const generateVoiceResponse = async ({
  message,
  conversation = [],
  language,
}) => {
  try {
    // ==========================
    // Validation
    // ==========================
    if (!message || !message.trim()) {
      throw new Error("Voice message is required.");
    }

    // ==========================
    // Build Conversation
    // ==========================
    const messages = [
      ...conversation,
      {
        role: "user",
        text: message.trim(),
      },
    ];

    // ==========================
    // Generate AI Response
    // ==========================
    const reply = await generateResponse(messages, { language });

    if (!reply || !reply.trim()) {
      throw new Error("AI returned an empty response.");
    }

    return reply.trim();
  } catch (error) {
    console.error(
      "Voice AI Service Error:",
      error
    );

    throw error;
  }
};