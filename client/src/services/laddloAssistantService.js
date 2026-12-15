import BASE_URL from "./api";
import { getOutputLanguage } from "../lib/outputLanguage";

const ENDPOINT = `${BASE_URL}/laddlo/assistant`;

const parseError = async (response) => {
  let payload = null;

  try {
    payload = await response.json();
  } catch {
    /* non-JSON response */
  }

  const error = new Error(
    payload?.message || `Laddlo could not answer right now (${response.status}).`
  );
  error.status = response.status;
  throw error;
};

/**
 * Stream a grounded product-guide reply from Laddlo.
 *
 * Protocol: NDJSON events `{type:"meta"|"delta"|"done"|"error"}`.
 * Works for guests and signed-in users; the browser token is optional.
 */
export const streamLaddloAssistant = async (
  {
    message,
    history = [],
    image = null,
    path = "",
    pageTitle = "",
    language = getOutputLanguage(),
  },
  { onDelta, onDone, signal } = {}
) => {
  const form = new FormData();
  form.append("message", message || "");
  form.append("history", JSON.stringify(Array.isArray(history) ? history.slice(-16) : []));
  form.append("path", path || "");
  form.append("pageTitle", pageTitle || "");
  form.append("language", language || "en");

  if (image) form.append("image", image);

  const headers = { Accept: "application/x-ndjson" };
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers,
    body: form,
    signal,
  });

  if (!response.ok) await parseError(response);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let finalText = "";
  let streamError = null;

  const handleLine = (line) => {
    if (!line.trim()) return;

    let event;
    try {
      event = JSON.parse(line);
    } catch {
      return;
    }

    if (event.type === "delta") {
      text += event.text || "";
      onDelta?.(event.text || "");
    } else if (event.type === "done") {
      finalText = event.text || text;
    } else if (event.type === "error") {
      streamError = new Error(event.message || "Laddlo could not answer.");
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    let index;
    while ((index = buffer.indexOf("\n")) >= 0) {
      handleLine(buffer.slice(0, index));
      buffer = buffer.slice(index + 1);
    }
  }

  if (buffer.trim()) handleLine(buffer.trim());
  if (streamError) throw streamError;

  const answer = (finalText || text).trim();
  if (!answer) throw new Error("Laddlo returned an empty answer. Please try again.");

  onDone?.(answer);
  return answer;
};
