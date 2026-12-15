import { randomUUID } from "node:crypto";
import fs from "fs";
import path from "path";

import Chat from "../models/Chat.js";
import ChatSettings from "../models/ChatSettings.js";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import {
  CHAT_FILES_DIR,
  MAX_IMAGE_INLINE_BYTES,
} from "./chatAttachment.controller.js";
import {
  buildSystemInstruction,
  describeGeminiError,
  streamChatReply,
  RESPONSE_STYLES,
} from "../services/gemini.service.js";
import {
  buildToolInstruction,
  executeTool,
  parseToolEnvelope,
  toolResultMessage,
} from "../services/tools.service.js";
import { languageInstruction } from "../utils/language.js";

// ==========================
// Limits & validation
// ==========================
const MAX_MESSAGE_CHARS = 32000;
const MAX_MESSAGES_PER_CHAT = 500;
const MAX_TITLE_CHARS = 120;
const CONTEXT_MESSAGE_LIMIT = 40; // turns sent to the model
const TEMP_CHAT_TTL_MS = 24 * 60 * 60 * 1000; // temporary chats cleaned after 24h

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const badRequest = (res, message) =>
  res.status(400).json({ success: false, message });

const notFound = (res) =>
  res.status(404).json({ success: false, message: "Chat not found." });

const ensureMsgIds = (chat) => {
  let changed = false;
  for (const m of chat.messages) {
    if (!m.msgId) {
      m.msgId = randomUUID();
      changed = true;
    }
  }
  return changed;
};

const findMessageIndex = (chat, msgId) =>
  chat.messages.findIndex((m) => m.msgId === msgId);

const setMetadata = (chat) => {
  chat.metadata = { ...(chat.metadata || {}), messageCount: chat.messages.length };
  chat.markModified("metadata");
};

// Validate a style, falling back to the user's saved default, then "standard"
const validateStyle = (style, fallback) => {
  const pick = (s) =>
    Object.prototype.hasOwnProperty.call(RESPONSE_STYLES, s || "") ? s : null;
  return pick(style) || pick(fallback) || "standard";
};

// ==========================
// Conversation management
// ==========================

export const createChat = async (req, res) => {
  try {
    const temporary = req.body?.temporary === true;

    const chat = await Chat.create({
      user: req.user.id,
      title: "New Chat",
      messages: [],
      temporary,
      metadata: { messageCount: 0 },
    });

    return res.status(201).json({ success: true, chat });
  } catch (error) {
    console.error("Create Chat Error:", error);
    return res.status(500).json({ success: false, message: "Failed to create chat." });
  }
};

/**
 * List/search conversations.
 * GET /api/chat?q=&filter=all|pinned|archived&limit=
 * Returns compact docs (last message only) for the sidebar.
 */
export const getChats = async (req, res) => {
  try {
    // Opportunistic cleanup of expired temporary chats
    Chat.deleteMany({ temporary: true, updatedAt: { $lt: new Date(Date.now() - TEMP_CHAT_TTL_MS) } })
      .exec()
      .catch(() => {});

    const filter = String(req.query.filter || "all");
    const q = (req.query.q || "").trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);

    const query = { user: req.user.id };

    // NOTE: legacy documents predate the archived/pinned/temporary fields.
    // `{field: false}` does NOT match documents where the field is absent,
    // so negative filters must use `$ne: true` to keep old chats visible.
    if (filter === "archived") {
      query.archived = true;
      query.temporary = { $ne: true };
    } else if (filter === "pinned") {
      query.pinned = true;
      query.archived = { $ne: true };
      query.temporary = { $ne: true };
    } else {
      query.archived = { $ne: true };
      query.temporary = { $ne: true };
    }

    if (q) {
      const re = new RegExp(escapeRegex(q), "i");
      query.$or = [{ title: re }, { "messages.text": re }];
    }

    const chats = await Chat.find(query)
      .select("-__v")
      .limit(limit)
      .sort({ pinned: -1, updatedAt: -1 })
      .lean();

    // Sidebar preview: last message of each chat
    const shaped = chats.map((c) => {
      const last = Array.isArray(c.messages) ? c.messages[c.messages.length - 1] : null;
      const { messages, ...rest } = c;
      return {
        ...rest,
        messageCount: c.metadata?.messageCount ?? (messages ? messages.length : 0),
        preview: last ? String(last.text || "").slice(0, 100) : "",
      };
    });

    return res.json({ success: true, chats: shaped });
  } catch (error) {
    console.error("Get Chats Error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch chats." });
  }
};

export const getChat = async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    let dirty = ensureMsgIds(chat);

    // Normalize any message left in "streaming" state by a crashed request
    for (const m of chat.messages) {
      if (m.status === "streaming") {
        m.status = m.text?.trim() ? "stopped" : "failed";
        dirty = true;
      }
    }

    if (dirty) await chat.save();

    return res.json({ success: true, chat });
  } catch (error) {
    console.error("Get Chat Error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch chat." });
  }
};

/**
 * PATCH /api/chat/:id  — rename / pin / archive
 */
export const updateChat = async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    const { title, pinned, archived } = req.body || {};

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return badRequest(res, "Title must be a non-empty string.");
      }
      if (title.trim().length > MAX_TITLE_CHARS) {
        return badRequest(res, `Title must be at most ${MAX_TITLE_CHARS} characters.`);
      }
      chat.title = title.trim();
    }

    if (pinned !== undefined) {
      if (typeof pinned !== "boolean") return badRequest(res, "'pinned' must be a boolean.");
      chat.pinned = pinned;
    }

    if (archived !== undefined) {
      if (typeof archived !== "boolean") return badRequest(res, "'archived' must be a boolean.");
      chat.archived = archived;
    }

    await chat.save();
    return res.json({ success: true, chat });
  } catch (error) {
    console.error("Update Chat Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update chat." });
  }
};

/**
 * POST /api/chat/:id/branch — duplicate conversation (up to a message)
 * so users can explore alternatives without destroying the original.
 */
export const branchChat = async (req, res) => {
  try {
    const source = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!source) return notFound(res);

    let messages = source.messages;

    const atMsgId = req.body?.atMsgId;
    if (atMsgId) {
      const idx = findMessageIndex(source, atMsgId);
      if (idx === -1) return badRequest(res, "Message not found in this chat.");
      messages = source.messages.slice(0, idx + 1);
    }

    const chat = await Chat.create({
      user: req.user.id,
      title: `Branch of ${source.title}`.slice(0, MAX_TITLE_CHARS),
      messages: messages.map((m) => ({
        msgId: randomUUID(),
        role: m.role,
        text: m.text,
        attachments: m.attachments || [],
        model: m.model || "",
        status: m.status === "streaming" ? "stopped" : m.status || "complete",
        citations: m.citations || [],
      })),
      branchOf: source._id,
      metadata: { messageCount: messages.length },
    });

    return res.status(201).json({ success: true, chat });
  } catch (error) {
    console.error("Branch Chat Error:", error);
    return res.status(500).json({ success: false, message: "Failed to branch chat." });
  }
};

export const deleteChat = async (req, res) => {
  try {
    const chat = await Chat.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    // Best-effort cleanup of this chat's stored attachments (private dir)
    const names = new Set();
    for (const m of chat.messages) {
      for (const a of m.attachments || []) names.add(path.basename(String(a.url || "")));
    }
    for (const s of chat.metadata?.staged || []) names.add(String(s.name));
    for (const n of names) {
      if (!/^[\w.\-]+$/.test(n)) continue;
      try {
        const file = path.join(CHAT_FILES_DIR, n);
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {
        /* ignore */
      }
    }

    return res.json({ success: true, message: "Chat deleted successfully." });
  } catch (error) {
    console.error("Delete Chat Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete chat." });
  }
};

// ==========================
// Generation core (streaming + non-streaming)
// ==========================

const validateNewMessage = (chat, text) => {
  if (typeof text !== "string" || !text.trim()) return "Message is required.";
  if (text.length > MAX_MESSAGE_CHARS)
    return `Message is too long (max ${MAX_MESSAGE_CHARS.toLocaleString()} characters).`;
  if (chat.messages.length >= MAX_MESSAGES_PER_CHAT)
    return `This conversation reached its limit of ${MAX_MESSAGES_PER_CHAT} messages. Start a new chat.`;
  return null;
};

/**
 * Build Gemini contents including attachment context:
 *  - text files/PDFs/XLSX summaries are appended as labeled text sections
 *  - images are inlined as base64 parts (verified capability)
 * Replaces buildContents for the generation path.
 */
const buildContentsWithAttachments = async (messages, limit = CONTEXT_MESSAGE_LIMIT) => {
  const recent = messages
    .filter(
      (m) =>
        (m.text || "").trim() ||
        (m.attachments || []).some((a) => a.status === "ready")
    )
    .slice(-limit);

  const contents = [];
  for (const m of recent) {
    const role = m.role === "assistant" ? "model" : "user";
    const parts = [];
    let note = "";

    for (const a of m.attachments || []) {
      if (a.status !== "ready") continue;
      const name = path.basename(String(a.url || ""));
      if ((a.mimetype || "").startsWith("image/")) {
        try {
          const file = path.join(CHAT_FILES_DIR, name);
          const st = fs.statSync(file);
          if (st.size <= MAX_IMAGE_INLINE_BYTES) {
            parts.push({
              inlineData: {
                mimeType: a.mimetype,
                data: fs.readFileSync(file).toString("base64"),
              },
            });
          } else {
            note += `\n[Image "${a.filename}" is too large to include inline.]`;
          }
        } catch {
          note += `\n[Image "${a.filename}" is unavailable.]`;
        }
      } else if (a.excerpt) {
        note += `\n\n--- Attached file: ${a.filename} ---\n${a.excerpt}`;
      }
    }

    const text = ((m.text || "") + note).trim() || "(see attached files)";
    parts.push({ text });
    contents.push({ role, parts });
  }
  return contents;
};

/** Dataset ids this chat may query (attached messages + still-staged files). */
const collectDatasetIds = (chat) => {
  const ids = new Set();
  for (const m of chat.messages) {
    for (const a of m.attachments || []) if (a.datasetId) ids.add(a.datasetId);
  }
  for (const s of chat.metadata?.staged || []) if (s.datasetId) ids.add(s.datasetId);
  return [...ids];
};

const MAX_TOOL_ROUNDS = 2; // <= 3 model calls per generation, hard-bounded

/**
 * Runs the model and writes NDJSON to the response when streaming.
 * Protocol:
 *   {"type":"meta","messageId":"..."}
 *   {"type":"delta","text":"..."}
 *   {"type":"done","message":{...},"chat":{...}}
 *   {"type":"error","message":"...","messageId":"..."}
 * Client disconnect => partial text saved with status "stopped".
 */
const runGeneration = async (
  req,
  res,
  chat,
  { stream, style, temperature, language }
) => {
  // History for the model: stored messages (placeholders with empty text are
  // excluded automatically), real user/model roles, attachment excerpts and
  // inlined images, last N turns.
  const contents = await buildContentsWithAttachments(chat.messages, CONTEXT_MESSAGE_LIMIT);
  const datasetIds = collectDatasetIds(chat);
  let systemInstruction = `${buildSystemInstruction(style)}\n\n${buildToolInstruction({ datasetIds })}`;

  // The user's chosen output language applies to prose, not code or data.
  const languageRule = languageInstruction(language);
  if (languageRule) systemInstruction += `\n\n${languageRule}`;

  // Personalization: append the user's saved custom instructions, if any.
  // Settings are optional — failures never block generation.
  try {
    const settings = await ChatSettings.findOne({ user: chat.user }).lean();
    if (settings?.customInstructions?.trim()) {
      systemInstruction += `\n\nUser's personal instructions (follow them unless they conflict with safety or core behaviour):\n${settings.customInstructions.trim()}`;
    }
  } catch {
    /* ignore */
  }

  // Tool-loop streaming state (JSON-envelope protocol, see tools.service.js).
  // Replies that LOOK like an envelope/fence are buffered instead of streamed
  // so raw JSON never flashes in the UI; ordinary prose streams live.
  const toolEvents = [];
  let roundSuppressed = false;
  let roundUndecided = true;
  const onDelta = stream
    ? (delta) => {
        if (roundUndecided) {
          const probe = delta.trimStart();
          if (probe.startsWith("{") || probe.startsWith("``")) {
            roundSuppressed = true;
            roundUndecided = false;
            return;
          }
          if (probe.length > 0) roundUndecided = false;
        }
        if (!roundSuppressed) writeLine({ type: "delta", text: delta });
      }
    : undefined;

  const assistantMsg = chat.messages[chat.messages.length - 1];
  if (!assistantMsg || assistantMsg.role !== "assistant" || assistantMsg.text !== "") {
    return res.status(500).json({ success: false, message: "Internal state error." });
  }
  assistantMsg.model = GEMINI_TEXT_MODEL;

  // Client-abort detection: res "close" fires on normal end (writableEnded
  // true => ignore) or premature termination (writableEnded false => aborted).
  let clientGone = false;
  const onClose = () => {
    if (!res.writableEnded) clientGone = true;
  };
  res.on("close", onClose);

  const writeLine = (obj) => {
    if (clientGone || res.writableEnded) return;
    try {
      res.write(JSON.stringify(obj) + "\n");
    } catch {
      clientGone = true;
    }
  };

  if (stream) {
    res.status(200);
    res.set({
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders?.();
    writeLine({ type: "meta", messageId: assistantMsg.msgId });
  }

  try {
    let finalText = "";

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      roundSuppressed = false;
      roundUndecided = true;
      const isLastRound = round === MAX_TOOL_ROUNDS;

      const { text, aborted } = await streamChatReply({
        contents,
        systemInstruction,
        temperature,
        onDelta,
        isAborted: () => clientGone,
      });

      const trimmed = text.trim();

      if (aborted || clientGone) {
        // Client stopped mid-generation: persist the partial (an envelope
        // round with suppressed deltas is still a valid partial).
        assistantMsg.text = trimmed;
        assistantMsg.status = "stopped";
        assistantMsg.toolEvents = toolEvents;
        setMetadata(chat);
        await chat.save().catch(() => {});
        return;
      }

      const env = isLastRound ? null : parseToolEnvelope(trimmed);

      if (!env) {
        // Final answer. If its deltas were buffered (JSON/fence-looking),
        // flush the whole text as a single delta now.
        if (stream && roundSuppressed && trimmed) {
          writeLine({ type: "delta", text: trimmed });
        }
        finalText = trimmed;
        break;
      }

      // ---- tool round: validate + execute server-side, then feed back ----
      // Tool events are streamed ONLY in stream mode — writing to a non-
      // streaming res would corrupt the single JSON payload.
      if (stream) writeLine({ type: "tool", name: env.name, status: "executing" });
      const result = await executeTool(env, { datasetIds });
      toolEvents.push({ name: env.name, ok: result.ok });
      if (stream) writeLine({ type: "tool", name: env.name, status: "done", ok: result.ok });

      contents.push({ role: "model", parts: [{ text: trimmed }] });
      contents.push({ role: "user", parts: [{ text: toolResultMessage(env.name, result) }] });
    }

    assistantMsg.text = finalText;
    assistantMsg.toolEvents = toolEvents;
    assistantMsg.status = "complete";
    if (!assistantMsg.text) assistantMsg.status = "failed";
    setMetadata(chat);
    await chat.save();

    if (clientGone) return;

    if (stream) {
      writeLine({
        type: "done",
        message: assistantMsg.toObject ? assistantMsg.toObject() : assistantMsg,
        chat,
      });
      return res.end();
    }

    return res.json({ success: true, reply: assistantMsg.text, chat, toolsUsed: toolEvents });
  } catch (error) {
    console.error("Generate Error:", error);
    const message = describeGeminiError(error);

    assistantMsg.status = "failed";
    if (!assistantMsg.text) assistantMsg.text = "";
    setMetadata(chat);
    await chat.save().catch(() => {});

    if (clientGone) return;

    if (stream) {
      writeLine({ type: "error", message, messageId: assistantMsg.msgId });
      return res.end();
    }

    const status = error?.status === 503 ? 503 : 500;
    return res.status(status).json({ success: false, message });
  } finally {
    res.off?.("close", onClose);
  }
};

/**
 * POST /api/chat/:id/message   (body: {message, style?, temperature?, stream?})
 * Streaming when ?stream=1 or body.stream — NDJSON; otherwise classic JSON.
 */
export const sendMessage = async (req, res) => {
  try {
    const stream = req.query.stream === "1" || req.body?.stream === true;
    const { message, style, temperature, language } = req.body || {};
    // Personalized default style when the client didn't send one
    const saved = await ChatSettings.findOne({ user: req.user.id })
      .lean()
      .catch(() => null);

    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    const invalid = validateNewMessage(chat, message);
    if (invalid) {
      if (stream) {
        res.set("Content-Type", "application/x-ndjson; charset=utf-8");
        return res.end(JSON.stringify({ type: "error", message: invalid }) + "\n");
      }
      return badRequest(res, invalid);
    }

    // ---- staged attachments: resolve names against server-side records ----
    const requested = Array.isArray(req.body?.attachments)
      ? [...new Set(req.body.attachments.slice(0, 10).map((x) => path.basename(String(x))))]
      : [];
    const stagedList = Array.isArray(chat.metadata?.staged) ? chat.metadata.staged : [];
    const messageAttachments = [];
    for (const name of requested) {
      const rec = stagedList.find((s) => s.name === name);
      const reject = (msg) => {
        if (stream) {
          res.set("Content-Type", "application/x-ndjson; charset=utf-8");
          return res.end(JSON.stringify({ type: "error", message: msg }) + "\n");
        }
        return badRequest(res, msg);
      };
      if (!rec) {
        return reject("One of the attachments is no longer available for this chat. Please re-upload it.");
      }
      if (rec.status !== "ready") {
        return reject(
          `Attachment "${rec.filename}" could not be processed: ${rec.error || "unknown error"} Remove it and try again.`
        );
      }
      messageAttachments.push({
        filename: rec.filename,
        mimetype: rec.mimetype,
        size: rec.size,
        url: `/api/chat/${chat._id}/files/${name}`,
        status: "ready",
        excerpt: rec.excerpt || "",
        error: "",
        datasetId: rec.datasetId || "",
      });
    }

    ensureMsgIds(chat);

    const now = new Date();
    chat.messages.push({
      msgId: randomUUID(),
      role: "user",
      text: message.trim(),
      attachments: messageAttachments,
      status: "complete",
      createdAt: now,
      updatedAt: now,
    });

    // Sent attachments move from "staged" into the message itself
    if (requested.length) {
      chat.metadata = {
        ...(chat.metadata || {}),
        staged: stagedList.filter((s) => !requested.includes(s.name)),
      };
      chat.markModified("metadata");
    }

    // Auto-title from the first message (existing behaviour)
    if (chat.title === "New Chat") {
      const t = message.trim();
      chat.title = t.length > 40 ? t.substring(0, 40) + "..." : t;
    }

    chat.messages.push({
      msgId: randomUUID(),
      role: "assistant",
      text: "",
      status: "streaming",
      model: "gemini",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    setMetadata(chat);
    await chat.save();

    return runGeneration(req, res, chat, {
      stream,
      style: validateStyle(style, saved?.defaultStyle),
      language,
      temperature:
        typeof temperature === "number" && temperature >= 0 && temperature <= 2
          ? temperature
          : undefined,
    });
  } catch (error) {
    console.error("Send Message Error:", error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: error.message || "Failed to send message." });
    }
    try {
      res.write(JSON.stringify({ type: "error", message: "Internal error." }) + "\n");
      res.end();
    } catch {
      /* ignore */
    }
  }
};

/**
 * POST /api/chat/:id/messages/:msgId/edit — edit a user message,
 * truncate everything after it and regenerate (streaming supported).
 */
export const editMessage = async (req, res) => {
  try {
    const stream = req.query.stream === "1" || req.body?.stream === true;
    const { text, style, temperature, language } = req.body || {};
    // Personalized default style when the client didn't send one
    const saved = await ChatSettings.findOne({ user: req.user.id })
      .lean()
      .catch(() => null);
    const invalidText =
      typeof text !== "string" || !text.trim()
        ? "Message is required."
        : text.length > MAX_MESSAGE_CHARS
          ? `Message is too long (max ${MAX_MESSAGE_CHARS.toLocaleString()} characters).`
          : null;
    if (invalidText) {
      if (stream) {
        res.set("Content-Type", "application/x-ndjson; charset=utf-8");
        return res.end(JSON.stringify({ type: "error", message: invalidText }) + "\n");
      }
      return badRequest(res, invalidText);
    }

    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    const idx = findMessageIndex(chat, req.params.msgId);
    if (idx === -1) return badRequest(res, "Message not found in this chat.");
    if (chat.messages[idx].role !== "user") {
      return badRequest(res, "Only user messages can be edited. Use regenerate for assistant replies.");
    }

    // Keep messages up to the edited one, update its text
    chat.messages = chat.messages.slice(0, idx + 1);
    chat.messages[idx].text = text.trim();
    chat.messages[idx].updatedAt = new Date();

    // New assistant placeholder
    chat.messages.push({
      msgId: randomUUID(),
      role: "assistant",
      text: "",
      status: "streaming",
      model: "gemini",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    setMetadata(chat);
    await chat.save();

    return runGeneration(req, res, chat, {
      stream,
      style: validateStyle(style, saved?.defaultStyle),
      language,
      temperature:
        typeof temperature === "number" && temperature >= 0 && temperature <= 2
          ? temperature
          : undefined,
    });
  } catch (error) {
    console.error("Edit Message Error:", error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: error.message || "Failed to edit message." });
    }
    try {
      res.write(JSON.stringify({ type: "error", message: "Internal error." }) + "\n");
      res.end();
    } catch {
      /* ignore */
    }
  }
};

/**
 * POST /api/chat/:id/messages/:msgId/regenerate — regenerate the LAST
 * assistant reply (also used as "retry" for failed responses).
 */
export const regenerateMessage = async (req, res) => {
  try {
    const stream = req.query.stream === "1" || req.body?.stream === true;
    const { style, temperature, language } = req.body || {};
    // Personalized default style when the client didn't send one
    const saved = await ChatSettings.findOne({ user: req.user.id })
      .lean()
      .catch(() => null);

    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    const idx = findMessageIndex(chat, req.params.msgId);
    if (idx === -1) return badRequest(res, "Message not found in this chat.");
    if (chat.messages[idx].role === "user") {
      return badRequest(res, "That is a user message — use edit instead.");
    }
    if (idx !== chat.messages.length - 1) {
      return badRequest(
        res,
        "Only the latest response can be regenerated. Use edit on an earlier message, or branch the chat."
      );
    }

    // Drop the old reply and re-run from the remaining history
    chat.messages = chat.messages.slice(0, idx);
    chat.messages.push({
      msgId: randomUUID(),
      role: "assistant",
      text: "",
      status: "streaming",
      model: "gemini",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    setMetadata(chat);
    await chat.save();

    return runGeneration(req, res, chat, {
      stream,
      style: validateStyle(style, saved?.defaultStyle),
      language,
      temperature:
        typeof temperature === "number" && temperature >= 0 && temperature <= 2
          ? temperature
          : undefined,
    });
  } catch (error) {
    console.error("Regenerate Error:", error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: error.message || "Failed to regenerate." });
    }
    try {
      res.write(JSON.stringify({ type: "error", message: "Internal error." }) + "\n");
      res.end();
    } catch {
      /* ignore */
    }
  }
};

// ==========================
// Message-level operations
// ==========================

export const deleteMessage = async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    const idx = findMessageIndex(chat, req.params.msgId);
    if (idx === -1) return badRequest(res, "Message not found in this chat.");

    chat.messages.splice(idx, 1);
    setMetadata(chat);
    await chat.save();

    return res.json({ success: true, chat });
  } catch (error) {
    console.error("Delete Message Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete message." });
  }
};

export const setFeedback = async (req, res) => {
  try {
    const { value } = req.body || {};
    if (value !== "up" && value !== "down" && value !== null) {
      return badRequest(res, "Feedback must be 'up', 'down' or null.");
    }

    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return notFound(res);

    const idx = findMessageIndex(chat, req.params.msgId);
    if (idx === -1) return badRequest(res, "Message not found in this chat.");

    chat.messages[idx].feedback = value;
    await chat.save();

    return res.json({ success: true, chat });
  } catch (error) {
    console.error("Feedback Error:", error);
    return res.status(500).json({ success: false, message: "Failed to save feedback." });
  }
};

// ==========================
// Personalization settings
// ==========================

/** GET /api/chat/settings — current user's chat personalization */
export const getChatSettings = async (req, res) => {
  try {
    const doc = await ChatSettings.findOne({ user: req.user.id }).lean();
    return res.json({
      success: true,
      settings: {
        defaultStyle: doc?.defaultStyle || "standard",
        customInstructions: doc?.customInstructions || "",
      },
    });
  } catch (error) {
    console.error("Get Chat Settings Error:", error);
    return res.status(500).json({ success: false, message: "Failed to load settings." });
  }
};

/** PUT /api/chat/settings — save personalization (upsert) */
export const updateChatSettings = async (req, res) => {
  try {
    const { defaultStyle, customInstructions } = req.body || {};
    const style = validateStyle(defaultStyle, "standard");
    const instructions =
      typeof customInstructions === "string" ? customInstructions.trim() : "";
    if (instructions.length > 1000) {
      return badRequest(res, "Custom instructions are too long (max 1000 characters).");
    }

    const doc = await ChatSettings.findOneAndUpdate(
      { user: req.user.id },
      { $set: { defaultStyle: style, customInstructions: instructions } },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    ).lean();

    return res.json({
      success: true,
      settings: {
        defaultStyle: doc?.defaultStyle || style,
        customInstructions: doc?.customInstructions || instructions,
      },
    });
  } catch (error) {
    console.error("Update Chat Settings Error:", error);
    return res.status(500).json({ success: false, message: "Failed to save settings." });
  }
};
