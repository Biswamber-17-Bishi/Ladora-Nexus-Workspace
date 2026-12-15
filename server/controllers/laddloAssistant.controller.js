import { detectImageType } from "../middleware/laddloAssistant.middleware.js";
import {
  laddloGuideModel,
  streamLaddloGuide,
  validateAssistantMessage,
} from "../services/laddloAssistant.service.js";

const parseHistory = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLine = (res, payload) => {
  if (!res.writableEnded) res.write(`${JSON.stringify(payload)}\n`);
};

/**
 * POST /api/laddlo/assistant
 *
 * Streaming NDJSON: {type:"meta"} → {type:"delta"}* → {type:"done"}.
 * Works for signed-in users and landing-page guests. Nothing is persisted.
 */
export const guide = async (req, res) => {
  const message = String(req.body?.message || "");
  const history = parseHistory(req.body?.history);
  const pathname = String(req.body?.path || "").slice(0, 200);
  const pageTitle = String(req.body?.pageTitle || "").slice(0, 120);
  const language = String(req.body?.language || "en").slice(0, 12);

  let image = null;
  if (req.file?.buffer?.length) {
    const mimeType = detectImageType(req.file.buffer);
    if (!mimeType) {
      return res.status(400).json({
        success: false,
        message: "That file is not a valid PNG, JPG, WEBP or GIF image.",
      });
    }

    image = {
      mimeType,
      data: req.file.buffer.toString("base64"),
      name: String(req.file.originalname || "image").slice(0, 120),
    };
  }

  const validation = validateAssistantMessage(message, image);
  if (validation) {
    return res.status(400).json({ success: false, message: validation });
  }

  res.status(200);
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  let clientGone = false;
  const onClose = () => {
    clientGone = true;
  };
  res.on("close", onClose);

  writeLine(res, { type: "meta", model: laddloGuideModel });

  try {
    const { text, aborted } = await streamLaddloGuide({
      message,
      history,
      image,
      pathname,
      pageTitle,
      language,
      userName: req.user?.name || req.user?.fullName || "",
      onDelta: (delta) => {
        if (!clientGone) writeLine(res, { type: "delta", text: delta });
      },
      isAborted: () => clientGone,
    });

    if (clientGone) return;

    if (aborted || !String(text || "").trim()) {
      writeLine(res, {
        type: "error",
        message: "The reply stopped before any text was produced. Please try again.",
      });
      return res.end();
    }

    writeLine(res, { type: "done", text: String(text).trim() });
    return res.end();
  } catch (error) {
    console.error("Laddlo guide error:", error);

    if (!clientGone) {
      writeLine(res, {
        type: "error",
        message: error?.message || "Laddlo could not answer right now.",
      });
    }

    return res.end();
  } finally {
    res.off?.("close", onClose);
  }
};
