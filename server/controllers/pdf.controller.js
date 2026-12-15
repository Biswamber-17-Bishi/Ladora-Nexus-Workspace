import fs from "fs";
import PDF from "../models/PDF.js";
import { extractPDFText } from "../services/pdf.service.js";
import {
  generatePDFSummary,
  generateStudyNotes,
  generateMCQs,
  generateInterviewQuestions,
  generateFlashcards,
  chatWithPDF,
} from "../services/gemini.service.js";

/**
 * Shared error responder for PDF endpoints.
 * Maps Mongoose CastError (invalid ObjectId) to 404, everything else to 500.
 */
const respondPdfError = (res, error, fallbackMessage) => {
  if (error && error.name === "CastError") {
    return res.status(404).json({
      success: false,
      message: "PDF not found.",
    });
  }

  return res.status(500).json({
    success: false,
    message: (error && error.message) || fallbackMessage,
  });
};

/**
 * Upload PDF
 * POST /api/pdf/upload
 */
export const uploadPDF = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file.",
      });
    }

    // Extract text from PDF
    const { text, pages } = await extractPDFText(req.file.path);

    // Generate AI Summary
    let summary = "";

    try {
      summary = await generatePDFSummary(text);
    } catch (aiError) {
      console.error("Summary Generation Error:", aiError.message);

      summary =
        "AI summary could not be generated at the moment. Please try again later.";
    }

    // Save PDF
    const pdf = await PDF.create({
      user: req.user.id,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      pages,
      extractedText: text,
      summary,
      uploadStatus: "completed",
    });

    res.status(201).json({
      success: true,
      message: "PDF uploaded successfully.",
      pdf,
    });
  } catch (error) {
    console.error("Upload PDF Error:", error);

    return respondPdfError(res, error, "Failed to upload PDF.");
  }
};

/**
 * Get All PDFs
 * GET /api/pdf
 */
export const getAllPDFs = async (req, res) => {
  try {
    const pdfs = await PDF.find({
      user: req.user.id,
    }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: pdfs.length,
      pdfs,
    });
  } catch (error) {
    console.error("Get PDFs Error:", error);

    return respondPdfError(res, error, "Failed to fetch PDFs.");
  }
};

/**
 * Get Single PDF
 * GET /api/pdf/:id
 */
export const getPDFById = async (req, res) => {
  try {
    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    res.status(200).json({
      success: true,
      pdf,
    });
  } catch (error) {
    console.error("Get PDF Error:", error);

    return respondPdfError(res, error, "Failed to fetch PDF.");
  }
};

/**
 * Get PDF Summary
 * GET /api/pdf/:id/summary
 */
export const getPDFSummary = async (req, res) => {
  try {
    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    const language = req.query.language;
    const isEnglish = !language || language === "en";

    if (pdf.summary && pdf.summary.trim() !== "" && isEnglish) {
      return res.status(200).json({
        success: true,
        summary: pdf.summary,
      });
    }

    const summary = await generatePDFSummary(pdf.extractedText, language);

    // Only English summaries are cached on the document, so a later language
    // change always regenerates instead of reusing English text.
    if (isEnglish) {
      pdf.summary = summary;
      await pdf.save();
    }

    res.status(200).json({
      success: true,
      summary,
    });
  } catch (error) {
    console.error("Summary Error:", error);

    return respondPdfError(res, error, "Failed to generate summary.");
  }
};
/**
 * Get Study Notes
 * GET /api/pdf/:id/notes
 */
export const getPDFNotes = async (req, res) => {
  try {
    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    const notes = await generateStudyNotes(
      pdf.extractedText,
      req.query.language
    );

    res.status(200).json({
      success: true,
      notes,
    });
  } catch (error) {
    console.error("Study Notes Error:", error);

    return respondPdfError(res, error, "Failed to generate study notes.");
  }
};

/**
 * Get MCQs
 * GET /api/pdf/:id/mcqs
 */
export const getPDFMCQs = async (req, res) => {
  try {
    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    const mcqs = await generateMCQs(
      pdf.extractedText,
      req.query.language
    );

    res.status(200).json({
      success: true,
      mcqs,
    });
  } catch (error) {
    console.error("MCQ Error:", error);

    return respondPdfError(res, error, "Failed to generate MCQs.");
  }
};

/**
 * Get Interview Questions
 * GET /api/pdf/:id/interview
 */
export const getPDFInterviewQuestions = async (req, res) => {
  try {
    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    const interview = await generateInterviewQuestions(
      pdf.extractedText,
      req.query.language
    );

    res.status(200).json({
      success: true,
      interview,
    });
  } catch (error) {
    console.error("Interview Error:", error);

    return respondPdfError(
      res,
      error,
      "Failed to generate interview questions."
    );
  }
};

/**
 * Get Flashcards
 * GET /api/pdf/:id/flashcards
 */
export const getPDFFlashcards = async (req, res) => {
  try {
    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    const flashcards = await generateFlashcards(
      pdf.extractedText,
      req.query.language
    );

    res.status(200).json({
      success: true,
      flashcards,
    });
  } catch (error) {
    console.error("Flashcards Error:", error);

    return respondPdfError(res, error, "Failed to generate flashcards.");
  }
};
/**
 * Chat With PDF
 * POST /api/pdf/:id/chat
 */
export const chatPDF = async (req, res) => {
  try {
    const { question, language } = req.body;

    if (!question || question.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Question is required.",
      });
    }

    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    const answer = await chatWithPDF(
      pdf.extractedText,
      question,
      language
    );

    res.status(200).json({
      success: true,
      question,
      answer,
    });
  } catch (error) {
    console.error("Chat PDF Error:", error);

    return respondPdfError(res, error, "Failed to chat with PDF.");
  }
};

/**
 * Delete PDF
 * DELETE /api/pdf/:id
 */
export const deletePDF = async (req, res) => {
  try {
    const pdf = await PDF.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: "PDF not found.",
      });
    }

    // Delete file from storage
    if (fs.existsSync(pdf.filePath)) {
      fs.unlinkSync(pdf.filePath);
    }

    await pdf.deleteOne();

    res.status(200).json({
      success: true,
      message: "PDF deleted successfully.",
    });
  } catch (error) {
    console.error("Delete PDF Error:", error);

    return respondPdfError(res, error, "Failed to delete PDF.");
  }
};