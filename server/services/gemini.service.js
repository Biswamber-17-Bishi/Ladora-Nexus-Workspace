import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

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
export async function generateResponse(messages) {
  const conversation = messages
    .map((msg) => {
      const role = msg.role === "user" ? "User" : "Assistant";
      return `${role}: ${msg.text}`;
    })
    .join("\n");

  return askGemini(`
You are Ladora Nexus AI.

Continue the following conversation naturally.

${conversation}

Assistant:
`);
}

/**
 * PDF Summary
 */
export async function generatePDFSummary(text) {
  return askGemini(`
You are an expert document analyst.

Summarize this PDF.

Requirements:
- Simple English
- Bullet points
- Maximum 300 words
- Highlight important concepts
- Mention key takeaways

PDF:

${text}
`);
}

/**
 * Study Notes
 */
export async function generateStudyNotes(text) {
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

PDF:

${text}
`);
}

/**
 * Chat with PDF
 */
export async function chatWithPDF(pdfText, question) {
  return askGemini(`
You are an intelligent PDF assistant.

Answer ONLY using the uploaded PDF.

Rules:
- Do not make up information.
- If the answer is not available inside the PDF, reply:
"I couldn't find this information in the uploaded PDF."

PDF:

${pdfText}

Question:

${question}
`);
}

/**
 * MCQ Generator
 */
export async function generateMCQs(text) {
  return askGemini(`
Generate 10 multiple-choice questions from this document.

Requirements:
- Four options (A, B, C, D)
- Mention the correct answer
- Give a one-line explanation
- Mix easy, medium, and difficult questions

PDF:

${text}
`);
}

/**
 * Interview Questions
 */
export async function generateInterviewQuestions(text) {
  return askGemini(`
Generate interview questions from this document.

Requirements:
- 5 Beginner questions
- 5 Intermediate questions
- 5 Advanced questions
- Include short expected answers

PDF:

${text}
`);
}
/**
 * Flashcards Generator
 */
export async function generateFlashcards(text) {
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

Format exactly like this:

Q: What is Artificial Intelligence?
A: Artificial Intelligence is the simulation of human intelligence by machines.

Q: What is Machine Learning?
A: Machine Learning is a branch of AI that enables systems to learn from data.

PDF:

${text}
`);
}