import fs from "fs";
import pdfParse from "pdf-parse";

/**
 * Extract text and page count from a PDF
 * @param {string} filePath
 * @returns {{ text: string, pages: number }}
 */
export const extractPDFText = async (filePath) => {
  try {
    const buffer = fs.readFileSync(filePath);

    const data = await pdfParse(buffer);

    return {
      text: data.text.trim(),
      pages: data.numpages,
    };
  } catch (error) {
    console.error("PDF Extraction Error:", error);

    throw new Error("Failed to extract text from PDF.");
  }
};