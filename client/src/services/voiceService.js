import BASE_URL from "./api";
import { getOutputLanguage } from "../lib/outputLanguage";

const getToken = () => localStorage.getItem("token");

// ==========================
// Generate Voice AI Response
// ==========================
export const generateVoiceResponse = async ({
  message,
  conversation = [],
}) => {
  const token = getToken();

  if (!token) {
    throw new Error("Authentication token not found.");
  }

  const response = await fetch(`${BASE_URL}/voice/message`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },

    body: JSON.stringify({
      message,
      conversation,
      language: getOutputLanguage(),
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to generate voice response."
    );
  }

  return data;
};