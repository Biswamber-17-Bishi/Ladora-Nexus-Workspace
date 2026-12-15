import BASE_URL from "./api";
import { getOutputLanguage } from "../lib/outputLanguage";

const API_URL = `${BASE_URL}/chat`;

const getToken = () => localStorage.getItem("token");

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

const parseError = async (res) => {
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body */
  }
  const err = new Error(data?.message || `Request failed (${res.status})`);
  err.status = res.status;
  throw err;
};

// ==========================
// Conversations
// ==========================

// List / search chats (shaped: no messages, has preview + messageCount)
export const getChats = async ({ q = "", filter = "all", limit = 100 } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (filter && filter !== "all") params.set("filter", filter);
  params.set("limit", String(limit));

  const res = await fetch(`${API_URL}?${params}`, { headers: getHeaders() });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// Get one chat (full messages)
export const getChat = async (id) => {
  const res = await fetch(`${API_URL}/${id}`, { headers: getHeaders() });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// Create new chat (temporary chats are hidden from normal history)
export const createChat = async (temporary = false) => {
  const res = await fetch(`${API_URL}/new`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ temporary }),
  });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// Rename / pin / archive
export const updateChat = async (id, patch) => {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify(patch),
  });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// Delete chat (+ stored attachments)
export const deleteChat = async (id) => {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// Duplicate conversation (optionally up to a message) for branching
export const branchChat = async (id, atMsgId) => {
  const res = await fetch(`${API_URL}/${id}/branch`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(atMsgId ? { atMsgId } : {}),
  });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// ==========================
// NDJSON streaming core
// Protocol: {"type":"meta"|"delta"|"tool"|"done"|"error", ...} one JSON per line.
// handlers: { onDelta(text), onTool({name, status, ok}) }
// ==========================
const streamRequest = async (path, body, handlers, signal) => {
  const onDelta = handlers?.onDelta;
  const onTool = handlers?.onTool;
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) await parseError(res);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let final = null;

  const handleLine = (line) => {
    let ev;
    try {
      ev = JSON.parse(line);
    } catch {
      return; // ignore malformed line
    }
    if (ev.type === "delta") {
      onDelta?.(ev.text);
    } else if (ev.type === "tool") {
      onTool?.({ name: ev.name, status: ev.status, ok: ev.ok });
    } else if (ev.type === "error") {
      const e = new Error(ev.message || "Generation failed.");
      e.fromStream = true;
      throw e;
    } else if (ev.type === "done") {
      final = ev;
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) handleLine(line);
    }
  }
  if (buf.trim()) handleLine(buf.trim());

  return final;
};

// Send a message (streaming). The reply language is read from the shared
// preference so every entry point (composer, regenerate, edit) agrees.
export const sendMessageStream = (chatId, body, handlers, signal) =>
  streamRequest(
    `/${chatId}/message?stream=1`,
    { ...body, language: getOutputLanguage() },
    handlers,
    signal
  );

// Edit a user message (truncates after it, regenerates — streaming)
export const editMessageStream = (chatId, msgId, body, handlers, signal) =>
  streamRequest(
    `/${chatId}/messages/${msgId}/edit?stream=1`,
    { ...body, language: getOutputLanguage() },
    handlers,
    signal
  );

// Regenerate / retry the latest assistant reply (streaming)
export const regenerateStream = (chatId, msgId, body, handlers, signal) =>
  streamRequest(
    `/${chatId}/messages/${msgId}/regenerate?stream=1`,
    { ...body, language: getOutputLanguage() },
    handlers,
    signal
  );

// Which tools are genuinely available right now (real server probe)
export const getToolsStatus = async () => {
  const res = await fetch(`${API_URL}/tools/status`, { headers: getHeaders() });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// ==========================
// Personalization settings
// ==========================

export const getChatSettings = async () => {
  const res = await fetch(`${API_URL}/settings`, { headers: getHeaders() });
  if (!res.ok) await parseError(res);
  return await res.json();
};

export const updateChatSettings = async (settings) => {
  const res = await fetch(`${API_URL}/settings`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(settings),
  });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// ==========================
// Message operations
// ==========================

export const deleteMessage = async (chatId, msgId) => {
  const res = await fetch(`${API_URL}/${chatId}/messages/${msgId}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  if (!res.ok) await parseError(res);
  return await res.json();
};

export const setFeedback = async (chatId, msgId, value) => {
  const res = await fetch(`${API_URL}/${chatId}/messages/${msgId}/feedback`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ value }),
  });
  if (!res.ok) await parseError(res);
  return await res.json();
};

// ==========================
// Attachments
// ==========================

/**
 * Upload a file to a chat. Uses XHR (not fetch) so we can report real
 * upload progress. Resolves with { attachment } — attachment.status may be
 * "failed" (processing could not complete) with a human-readable error.
 */
export const uploadAttachment = (chatId, file, onProgress) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/${chatId}/attachments`);
    xhr.setRequestHeader("Authorization", `Bearer ${getToken()}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* non-JSON body */
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.success) resolve(data);
      else reject(new Error(data?.message || `Upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));

    const form = new FormData();
    form.append("file", file, file.name);
    xhr.send(form);
  });

// Attachment URLs are stored relative ("/api/chat/...") — prefix API origin.
const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, "");

export const resolveAttachmentSrc = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
};
