import fs from "fs";
import path from "path";
import crypto from "crypto";
import Image from "../models/Image.js";
import { askGemini } from "./gemini.service.js";
import { resolveLanguage } from "../utils/language.js";

// Directory where edited (img2img) results are stored so user history
// stays permanent — Pollinations' hosted media URLs expire (~30 days).
const IMAGE_OUTPUT_DIR = "uploads/images";
if (!fs.existsSync(IMAGE_OUTPUT_DIR)) {
  fs.mkdirSync(IMAGE_OUTPUT_DIR, { recursive: true });
}

/**
 * Image models work best with English prompts. When the user writes in
 * another language we translate to English for the generation request while
 * keeping the original text on the saved record. Translation failure is
 * non-fatal: the original prompt is still attempted.
 */
const englishPrompt = async (prompt, language) => {
  if (resolveLanguage(language).code === "en") return prompt;

  try {
    const translated = await askGemini(`
Translate the following image-generation prompt into vivid, natural English.

Rules:
- Keep every visual detail, subject, style, and mood.
- Do not add commentary, quotes, or explanations.
- Return ONLY the translated prompt.

Prompt:
${prompt}
`);

    return translated?.trim() || prompt;
  } catch (error) {
    console.error("Image prompt translation failed:", error.message);
    return prompt;
  }
};

/**
 * Aspect Ratio → Width & Height
 */
const getImageSize = (aspectRatio) => {
  switch (aspectRatio) {
    case "16:9":
      return { width: 1280, height: 720 };

    case "9:16":
      return { width: 720, height: 1280 };

    case "4:3":
      return { width: 1024, height: 768 };

    case "1:1":
    default:
      return { width: 1024, height: 1024 };
  }
};

/**
 * Generate Image
 */
export const generateImage = async ({
  userId,
  prompt,
  style = "Realistic",
  aspectRatio = "1:1",
  language,
}) => {
  if (!prompt?.trim()) {
    throw new Error("Prompt is required.");
  }

  const basePrompt = await englishPrompt(prompt, language);
  const enhancedPrompt = `${basePrompt}, ${style}, ultra realistic, highly detailed, masterpiece, cinematic lighting, sharp focus`;

  const { width, height } = getImageSize(aspectRatio);

  const encodedPrompt = encodeURIComponent(enhancedPrompt);

  // Pollinations only accepts small integer seeds
  const seed = Math.floor(Math.random() * 1000000);

  const imageUrl =
    `https://image.pollinations.ai/prompt/${encodedPrompt}` +
    `?width=${width}` +
    `&height=${height}` +
    `&seed=${seed}` +
    `&model=flux` +
    `&nologo=true`;

  const image = await Image.create({
    user: userId,
    prompt,
    enhancedPrompt,
    style,
    aspectRatio,
    imageUrl,
    provider: "Pollinations",
  });

  return image;
};

/**
 * Aspect Ratio → output `size` for the edit endpoint.
 * flux.2-klein-4b honors arbitrary WxH values (verified), so every
 * ratio maps to a real size instead of falling back to square.
 */
const getEditSize = (aspectRatio) => {
  switch (aspectRatio) {
    case "16:9":
      return "1536x1024";
    case "9:16":
      return "1024x1536";
    case "4:3":
      return "1024x768";
    case "1:1":
    default:
      return "1024x1024";
  }
};

/**
 * Map Pollinations upstream failures to clear, actionable messages.
 */
const mapEditHttpError = (status, bodyText) => {
  let upstream = "";
  try {
    const parsed = JSON.parse(bodyText);
    upstream = parsed?.error?.message || parsed?.message || "";
  } catch {
    upstream = (bodyText || "").slice(0, 200);
  }

  if (status === 401) {
    return "Pollinations rejected the API key (401). Check POLLINATIONS_API_KEY in server/.env — get a free key at https://enter.pollinations.ai/keys";
  }
  if (status === 402) {
    return `Pollinations has no generation credit for this key (402). ${upstream}`.trim();
  }
  if (status === 429) {
    return `Rate limited by Pollinations (429). ${upstream || "Wait a moment and retry."}`.trim();
  }
  if (status === 404) {
    return "The selected img2img model is not available (404). Set POLLINATIONS_IMG2IMG_MODEL to another edit-capable model in server/.env.";
  }
  return `Pollinations image edit failed (HTTP ${status}).${upstream ? " " + upstream : ""}`;
};

/**
 * Image-to-Image (edit)
 * POST /api/image/edit
 *
 * Forwards the reference image + prompt to Pollinations' OpenAI-compatible
 * /v1/images/edits endpoint (requires POLLINATIONS_API_KEY), then stores the
 * result locally so history does not depend on expiring external URLs.
 */
export const editImage = async ({
  userId,
  prompt,
  style = "Realistic",
  aspectRatio = "1:1",
  file,
  language,
}) => {
  if (!prompt?.trim()) {
    const error = new Error("Prompt is required.");
    error.statusCode = 400;
    throw error;
  }

  if (!file || !file.buffer?.length) {
    const error = new Error("A reference image is required for image-to-image.");
    error.statusCode = 400;
    throw error;
  }

  const apiKey = (process.env.POLLINATIONS_API_KEY || "").trim();
  if (!apiKey) {
    const error = new Error(
      "Image-to-image needs a free Pollinations API key. Add POLLINATIONS_API_KEY to server/.env (free key: https://enter.pollinations.ai/keys), then restart the server. Text-to-image still works without it."
    );
    error.statusCode = 400;
    throw error;
  }

  const model =
    (process.env.POLLINATIONS_IMG2IMG_MODEL || "").trim() ||
    // flux.2-klein-4b: honors the size param, healthy, 60 rpm, free (verified)
    "black-forest-labs/flux.2-klein-4b";

  const basePrompt = await englishPrompt(prompt, language);
  const enhancedPrompt = `${basePrompt}, ${style}, ultra realistic, highly detailed, masterpiece, cinematic lighting, sharp focus`;

  const form = new FormData();
  form.append("model", model);
  form.append("prompt", enhancedPrompt);
  form.append("image[]", new Blob([file.buffer], { type: file.mimetype }), file.originalname || "reference.png");
  const size = getEditSize(aspectRatio);
  if (size) form.append("size", size);

  let res;
  try {
    res = await fetch("https://gen.pollinations.ai/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(120000),
    });
  } catch (e) {
    const error = new Error(
      `Could not reach Pollinations edit API (${e.name || "network error"}). Check your internet connection and retry.`
    );
    error.statusCode = 502;
    throw error;
  }

  const bodyText = await res.text();

  if (!res.ok) {
    const error = new Error(mapEditHttpError(res.status, bodyText));
    error.statusCode = res.status === 401 || res.status === 402 || res.status === 429 ? 400 : 502;
    throw error;
  }

  // OpenAI-shaped response: { data: [{ b64_json }] } (default) or [{ url }]
  let bytes = null;
  let contentType = "image/png";
  try {
    const json = JSON.parse(bodyText);
    const item = json?.data?.[0];
    if (item?.b64_json) {
      bytes = Buffer.from(item.b64_json, "base64");
    } else if (item?.url) {
      const dl = await fetch(item.url, { signal: AbortSignal.timeout(60000) });
      if (dl.ok) {
        contentType = dl.headers.get("content-type") || contentType;
        bytes = Buffer.from(await dl.arrayBuffer());
      }
    }
  } catch {
    // fall through to the error below
  }

  if (!bytes || !bytes.length) {
    const error = new Error("Pollinations returned an empty image result. Please retry.");
    error.statusCode = 502;
    throw error;
  }

  const ext =
    contentType.includes("jpeg") ? ".jpg" :
    contentType.includes("webp") ? ".webp" :
    ".png";
  const fileName = `edit-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  fs.writeFileSync(path.join(IMAGE_OUTPUT_DIR, fileName), bytes);

  const image = await Image.create({
    user: userId,
    prompt,
    enhancedPrompt,
    style,
    aspectRatio,
    imageUrl: `/uploads/images/${fileName}`,
    provider: `Pollinations (${model.split("/").pop()} img2img)`,
  });

  return image;
};

/**
 * Get Image History
 */
export const getImageHistory = async (userId) => {
  return await Image.find({ user: userId }).sort({
    createdAt: -1,
  });
};

/**
 * Delete Image
 */
export const deleteImage = async (imageId, userId) => {
  const image = await Image.findOne({
    _id: imageId,
    user: userId,
  });

  if (!image) {
    const error = new Error("Image not found.");
    error.statusCode = 404;
    throw error;
  }

  await image.deleteOne();

  return {
    success: true,
    message: "Image deleted successfully.",
  };
};