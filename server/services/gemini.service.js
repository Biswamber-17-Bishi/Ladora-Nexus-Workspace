import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// ==========================
// Chat-2.0 helpers (Milestone 2)
// ==========================

// Response-style presets map to real prompt-level instructions
// (a supported technique — no unsupported provider settings exposed).
export const RESPONSE_STYLES = {
  standard: "",
  concise: "Be concise: answer in as few words as possible while staying accurate.",
  detailed: "Be thorough: include reasoning, examples and structure where useful.",
  friendly: "Be warm and conversational while staying accurate.",
};

// Native functionCall parts are not emitted by the configured model
// (verified live); tools are instead described in the system instruction
// and the model answers with a strict JSON envelope the server validates.
export const SYSTEM_BASE = `You are Ladora Nexus AI, a helpful, accurate assistant inside the Ladora Nexus productivity workspace.

Rules:
- Prefer Markdown formatting: headings, lists, tables, fenced code blocks with the language tag, and $LaTeX$ for math when useful.
- Never wrap your entire answer in a single code block.
- If you are unsure, say so clearly instead of inventing facts.
- Code you produce must be complete and runnable unless you explain why it is partial.`;

/**
 * Build Gemini `contents` from stored chat messages.
 * Uses real turn roles (user -> "user", assistant -> "model") instead of
 * flattening into a single prompt. Only non-empty texts are sent.
 */
export const buildContents = (messages, limit = 40) => {
  const recent = messages
    .filter((m) => m && (m.text || "").trim().length > 0)
    .slice(-limit);

  return recent.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.text }],
  }));
};

export const buildSystemInstruction = (style = "standard", extra = "") => {
  const parts = [SYSTEM_BASE];
  const preset = RESPONSE_STYLES[style];
  if (preset) parts.push(preset);
  if (extra && extra.trim()) parts.push(`User preferences:\n${extra.trim()}`);
  return parts.join("\n\n");
};

/**
 * Map Gemini SDK / HTTP errors to user-facing messages (shared by
 * streaming and non-streaming paths).
 */
export const describeGeminiError = (error) => {
  if (!process.env.GEMINI_API_KEY) return "Gemini API key is missing.";
  if (error?.status === 429) return "Daily Gemini API quota exceeded. Please wait or use another API key.";
  if (error?.status === 503) return "Gemini AI is currently busy. Please try again in a few seconds.";
  if (error?.status === 404) return "The selected Gemini model is unavailable.";
  if (error?.name === "AbortError") return "Generation stopped.";
  return error?.message || "Gemini request failed.";
};

/**
 * Stream a chat completion.
 *
 * @param {object}   opts
 * @param {Array}    opts.contents        Gemini contents (see buildContents)
 * @param {string}   [opts.systemInstruction]
 * @param {number}   [opts.temperature]   provider-supported setting (0-2)
 * @param {(delta:string)=>void} opts.onDelta   called per text chunk
 * @param {()=>boolean} [opts.isAborted]  return true to stop consuming
 * @returns {Promise<{text:string, aborted:boolean}>}
 */
export async function streamChatReply({
  contents,
  systemInstruction,
  temperature,
  onDelta,
  isAborted,
}) {
  if (!process.env.GEMINI_API_KEY) {
    const e = new Error("GEMINI_API_KEY is missing in .env");
    e.status = 500;
    throw e;
  }

  const config = {};
  if (systemInstruction) config.systemInstruction = systemInstruction;
  if (typeof temperature === "number" && temperature >= 0 && temperature <= 2) {
    config.temperature = temperature;
  }

  const stream = await ai.models.generateContentStream({
    model: GEMINI_TEXT_MODEL,
    contents,
    config,
  });

  let text = "";
  let aborted = false;

  try {
    for await (const chunk of stream) {
      if (isAborted && isAborted()) {
        aborted = true;
        break;
      }
      const delta = chunk.text ?? "";
      if (delta) {
        text += delta;
        if (onDelta) onDelta(delta);
      }
    }
  } catch (error) {
    // If the client already went away, treat partial output as stopped
    if (aborted) return { text, aborted: true };
    throw error;
  }

  return { text, aborted };
}

/**
 * Generic Gemini Request
 */
export async function askGemini(prompt) {
    if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in .env");
  }

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
    });

    const text =
      response.text ??
      response.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error("Gemini returned an empty response.");
    }

    return text.trim();
  } catch (error) {
    console.error("❌ Gemini Error:", error);

    if (error.status === 429) {
      throw new Error(
        "Daily Gemini API quota exceeded. Please wait or use another API key."
      );
    }

    if (error.status === 503) {
      throw new Error("Gemini AI is temporarily unavailable.");
    }

    if (error.status === 404) {
      throw new Error("Selected Gemini model is unavailable.");
    }

    throw new Error(error.message || "Gemini request failed.");
  }
}

/**
 * AI Chat
 */
export async function generateResponse(messages, { language } = {}) {
  const conversation = messages
    .map((msg) => {
      const role = msg.role === "user" ? "User" : "Assistant";
      return `${role}: ${msg.text}`;
    })
    .join("\n");

  return askGemini(`
You are Ladora Nexus AI.

Continue the following conversation naturally.

${languageInstruction(language)}

${conversation}

Assistant:
`);
}

/**
 * PDF Summary
 */
export async function generatePDFSummary(text, language) {
  return askGemini(`
You are an expert document analyst.

Summarize this PDF.

Requirements:
- Simple, clear language
- Bullet points
- Maximum 300 words
- Highlight important concepts
- Mention key takeaways

${languageInstruction(language)}

PDF:

${text}
`);
}

/**
 * Study Notes
 */
export async function generateStudyNotes(text, language) {
  return askGemini(`
You are an expert teacher.

Convert the following PDF into structured study notes.

Requirements:
- Use clear headings
- Use subheadings where appropriate
- Use bullet points
- Explain concepts simply
- Highlight important definitions
- Mention formulas (if any)
- Mention important facts
- Mention exam tips
- Keep the notes well organized

${languageInstruction(language)}

PDF:

${text}
`);
}

/**
 * Chat with PDF
 */
export async function chatWithPDF(pdfText, question, language) {
  return askGemini(`
You are an intelligent PDF assistant.

Answer ONLY using the uploaded PDF.

Rules:
- Do not make up information.
- If the answer is not available inside the PDF, reply with the natural
  equivalent of: "I couldn't find this information in the uploaded PDF."

${languageInstruction(language)}

PDF:

${pdfText}

Question:

${question}
`);
}

/**
 * MCQ Generator
 */
export async function generateMCQs(text, language) {
  return askGemini(`
Generate 10 multiple-choice questions from this document.

Requirements:
- Four options (A, B, C, D)
- Mention the correct answer
- Give a one-line explanation
- Mix easy, medium, and difficult questions
- Keep the option letters A, B, C, and D unchanged.

${languageInstruction(language)}

PDF:

${text}
`);
}

/**
 * Interview Questions
 */
export async function generateInterviewQuestions(text, language) {
  return askGemini(`
Generate interview questions from this document.

Requirements:
- 5 Beginner questions
- 5 Intermediate questions
- 5 Advanced questions
- Include short expected answers

${languageInstruction(language)}

PDF:

${text}
`);
}
/**
 * Flashcards Generator
 */
export async function generateFlashcards(text, language) {
  return askGemini(`
You are an expert study assistant.

Create 15 high-quality flashcards from the following document.

Requirements:
- Focus on the most important concepts.
- Each flashcard must have:
  Q: <question>
  A: <answer>
- Keep answers short (1–3 sentences).
- Cover definitions, concepts, formulas, and key facts.
- Do not include any text outside the flashcards.
- Keep the "Q:" and "A:" prefixes exactly as written in English.

${languageInstruction(language)}

Format exactly like this:

Q: What is Artificial Intelligence?
A: Artificial Intelligence is the simulation of human intelligence by machines.

Q: What is Machine Learning?
A: Machine Learning is a branch of AI that enables systems to learn from data.

PDF:

${text}
`);
}