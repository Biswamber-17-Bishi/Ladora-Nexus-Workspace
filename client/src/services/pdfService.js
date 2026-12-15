import BASE_URL from "./api";
import { getOutputLanguage } from "../lib/outputLanguage";

const getToken = () => localStorage.getItem("token");

const getHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
});

// AI study tools answer in the user's chosen language. The code rides along
// as a query param on the GET endpoints and in the chat body below.
const withLanguage = (url) =>
  `${url}${url.includes("?") ? "&" : "?"}language=${encodeURIComponent(
    getOutputLanguage()
  )}`;

const pdfService = {
  // ==========================
  // Upload PDF
  // ==========================
  uploadPDF: async (file) => {
    const formData = new FormData();
    formData.append("pdf", file);

    const response = await fetch(`${BASE_URL}/pdf/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
      body: formData,
    });

    return await response.json();
  },

  // ==========================
  // Get All PDFs
  // ==========================
  getAllPDFs: async () => {
    const response = await fetch(`${BASE_URL}/pdf`, {
      headers: getHeaders(),
    });

    return await response.json();
  },

  // ==========================
  // Get Single PDF
  // ==========================
  getPDFById: async (id) => {
    const response = await fetch(`${BASE_URL}/pdf/${id}`, {
      headers: getHeaders(),
    });

    return await response.json();
  },

  // ==========================
  // AI Summary
  // ==========================
  getSummary: async (id) => {
    const response = await fetch(withLanguage(`${BASE_URL}/pdf/${id}/summary`), {
      headers: getHeaders(),
    });

    return await response.json();
  },

  // ==========================
  // Study Notes
  // ==========================
  getNotes: async (id) => {
    const response = await fetch(withLanguage(`${BASE_URL}/pdf/${id}/notes`), {
      headers: getHeaders(),
    });

    return await response.json();
  },

  // ==========================
  // MCQs
  // ==========================
  getMCQs: async (id) => {
    const response = await fetch(withLanguage(`${BASE_URL}/pdf/${id}/mcqs`), {
      headers: getHeaders(),
    });

    return await response.json();
  },

  // ==========================
  // Interview Questions
  // ==========================
  getInterviewQuestions: async (id) => {
    const response = await fetch(withLanguage(`${BASE_URL}/pdf/${id}/interview`), {
      headers: getHeaders(),
    });

    return await response.json();
  },

  // ==========================
  // Flashcards
  // ==========================
  getFlashcards: async (id) => {
    const response = await fetch(withLanguage(`${BASE_URL}/pdf/${id}/flashcards`), {
      headers: getHeaders(),
    });

    return await response.json();
  },

  // ==========================
  // Chat with PDF
  // ==========================
  chatWithPDF: async (id, question) => {
    const response = await fetch(`${BASE_URL}/pdf/${id}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ question, language: getOutputLanguage() }),
    });

    return await response.json();
  },

  // ==========================
  // Delete PDF
  // ==========================
  deletePDF: async (id) => {
    const response = await fetch(`${BASE_URL}/pdf/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });

    return await response.json();
  },
};

export default pdfService;