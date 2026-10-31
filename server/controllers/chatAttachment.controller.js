import fs from "fs";
import path from "path";
import mongoose from "mongoose";

import Chat from "../models/Chat.js";
import { CHAT_FILES_DIR } from "../middleware/chatAttachment.middleware.js";
import { extractPDFText } from "../services/pdf.service.js";

const MAX_EXCERPT_CHARS = 40000;
const STAGED_TTL_MS = 24 * 60 * 60 * 1000; // staged uploads expire after 24h
const MAX_IMAGE_INLINE_BYTES = 6 * 1024 * 1024; // images larger than this are not inlined
const DATA_ANALYZER_URL = process.env.DATA_ANALYZER_URL || "http://127.0.0.1:8000";

const TEXT_EXTS = [".txt", ".md", ".markdown", ".log", ".csv"];

const sanitizeFilename = (name) =>
  String(name || "file")
    .replace(/[^\w.\- ]+/g, "_")
    .slice(0, 120);

const excerptOf = (text) => String(text || "").slice(0, MAX_EXCERPT_CHARS);

/**
 * Ownership gate used by upload/download routes (also validates the id so
 * malformed ObjectIds become 404 instead of 500).
 */
export const requireOwnChat = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: "Chat not found." });
    }
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user.id });
    if (!chat) return res.status(404).json({ success: false, message: "Chat not found." });
    req.chat = chat;
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Best-effort cleanup: delete files in CHAT_FILES_DIR that no message or
 * staged upload references and that are older than 24h.
 */
const cleanupOrphans = async () => {
  try {
    const urls = await Chat.distinct("messages.attachments.url");
    const staged = await Chat.distinct("metadata.staged.name");
    const referenced = new Set();
    for (const u of urls) referenced.add(path.basename(String(u || "")));
    for (const s of staged) referenced.add(path.basename(String(s || "")));

    const files = await fs.promises.readdir(CHAT_FILES_DIR);
    const cutoff = Date.now() - STAGED_TTL_MS;
    for (const f of files) {
      if (referenced.has(f)) continue;
      const file = path.join(CHAT_FILES_DIR, f);
      try {
        const st = await fs.promises.stat(file);
        if (st.mtimeMs < cutoff) await fs.promises.unlink(file);
      } catch {
        /* raced with another delete */
      }
    }
  } catch {
    /* never block an upload on cleanup */
  }
};

/**
 * POST /api/chat/:id/attachments  (multipart field: "file")
 *
 * Processing per format — only what the backend can genuinely do:
 *  - PDF   -> pdf-parse text extraction
 *  - TXT/MD/LOG/CSV -> utf-8 read
 *  - XLSX  -> forwarded to the FastAPI Data Analyzer (real analysis)
 *  - PNG/JPG/WEBP -> stored; sent to Gemini as image parts at generation time
 *  - DOCX  -> rejected by the middleware (no backend processor exists)
 *
 * The authoritative record is stashed server-side in chat.metadata.staged;
 * the client only ever echoes back the generated file name on send.
 */
export const uploadAttachment = async (req, res) => {
  try {
    const chat = req.chat;
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file provided." });
    }

    const stored = req.file.filename;
    const ext = path.extname(stored).toLowerCase();
    const mimetype = req.file.mimetype || "application/octet-stream";

    const record = {
      name: stored,
      filename: sanitizeFilename(req.file.originalname),
      mimetype,
      size: req.file.size,
      at: Date.now(),
      status: "ready",
      excerpt: "",
      error: "",
      datasetId: "",
    };

    try {
      if (ext === ".pdf") {
        const { text } = await extractPDFText(req.file.path);
        record.excerpt = excerptOf(text);
        if (!record.excerpt.trim()) {
          record.status = "failed";
          record.error =
            "No extractable text in this PDF (it may be scanned images).";
        }
      } else if (TEXT_EXTS.includes(ext)) {
        const text = await fs.promises.readFile(req.file.path, "utf8");
        record.excerpt = excerptOf(text);
      } else if (ext === ".xlsx") {
        // Real integration with the existing Python Data Analyzer service.
        try {
          const form = new FormData();
          form.append(
            "file",
            new Blob([await fs.promises.readFile(req.file.path)]),
            record.filename
          );
          const r = await fetch(`${DATA_ANALYZER_URL}/api/data/upload`, {
            method: "POST",
            body: form,
            signal: AbortSignal.timeout(30000),
          });
          if (!r.ok) {
            const d = await r.json().catch(() => null);
            throw new Error(d?.detail || `Data Analyzer responded ${r.status}.`);
          }
          const d = await r.json();
          record.datasetId = d.dataset?.id || "";
          record.excerpt = excerptOf(
            JSON.stringify({ summary: d.summary, preview: d.preview, analysis: d.analysis }, null, 2)
          );
        } catch (e) {
          if (e?.name === "TypeError" || e?.name === "AbortError" || /fetch failed/i.test(e?.message || "")) {
            throw new Error(
              `Data Analyzer service (FastAPI) is not reachable at ${DATA_ANALYZER_URL}. Start it to analyze XLSX files.`
            );
          }
          throw e;
        }
      }
      // images: no server-side extraction — passed to the model as parts.
    } catch (error) {
      record.status = "failed";
      record.error = error.message || "Failed to process file.";
    }

    // Stash authoritatively server-side (also serves as the send allow-list)
    const prevStaged = Array.isArray(chat.metadata?.staged) ? chat.metadata.staged : [];
    chat.metadata = {
      ...(chat.metadata || {}),
      staged: [...prevStaged.filter((s) => Date.now() - s.at < STAGED_TTL_MS), record],
    };
    chat.markModified("metadata");

    cleanupOrphans().catch(() => {});
    await chat.save();

    return res.status(201).json({
      success: true,
      attachment: {
        id: record.name,
        filename: record.filename,
        mimetype,
        size: record.size,
        status: record.status,
        error: record.error,
      },
    });
  } catch (error) {
    console.error("Upload Attachment Error:", error);
    return res.status(500).json({ success: false, message: "Failed to store attachment." });
  }
};

/**
 * GET /api/chat/:id/files/:name — authenticated, ownership-checked download.
 * Accepts only files referenced by this chat's messages or currently staged
 * for it; path traversal is neutralized via basename + charset check.
 */
export const serveAttachment = async (req, res) => {
  try {
    const chat = req.chat;
    const name = path.basename(String(req.params.name || ""));
    if (!/^[\w.\-]+$/.test(name) || name === "." || name === "..") {
      return res.status(400).json({ success: false, message: "Invalid file name." });
    }

    const referenced = (chat.messages || []).some((m) =>
      (m.attachments || []).some((a) => path.basename(String(a.url || "")) === name)
    );
    const staged = (chat.metadata?.staged || []).some((s) => s.name === name);
    if (!referenced && !staged) {
      return res.status(404).json({ success: false, message: "Attachment not found." });
    }

    const file = path.join(CHAT_FILES_DIR, name);
    if (!fs.existsSync(file)) {
      return res.status(404).json({ success: false, message: "Attachment file is missing." });
    }

    res.set("Cache-Control", "private, max-age=3600");
    return res.sendFile(file);
  } catch (error) {
    console.error("Serve Attachment Error:", error);
    return res.status(500).json({ success: false, message: "Failed to read attachment." });
  }
};

export { CHAT_FILES_DIR, MAX_IMAGE_INLINE_BYTES };
