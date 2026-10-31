import multer from "multer";
import path from "path";
import fs from "fs";

/**
 * Chat attachment storage.
 *
 * Files live in `chat-files/` at the server root — deliberately OUTSIDE the
 * public `/uploads` static mount — so they are only reachable through the
 * authenticated GET /api/chat/:id/files/:name route (ownership enforced).
 */
export const CHAT_FILES_DIR = path.join(process.cwd(), "chat-files");

if (!fs.existsSync(CHAT_FILES_DIR)) {
  fs.mkdirSync(CHAT_FILES_DIR, { recursive: true });
}

const ALLOWED_EXT = new Set([
  ".pdf",
  ".txt",
  ".md",
  ".markdown",
  ".log",
  ".csv",
  ".xlsx",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, CHAT_FILES_DIR),
  filename: (req, file, cb) => {
    // Server-generated name: timestamp + randomness, extension from input.
    const ext = path.extname(file.originalname || "").toLowerCase().slice(0, 12);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();

  if (ext === ".docx" || ext === ".doc") {
    return cb(
      new Error(
        "DOCX is not supported yet. Upload PDF, TXT, CSV, XLSX or an image instead."
      ),
      false
    );
  }
  if (!ALLOWED_EXT.has(ext)) {
    return cb(
      new Error(
        "Unsupported file type. Allowed: PDF, TXT, MD, CSV, XLSX, PNG, JPG, WEBP."
      ),
      false
    );
  }
  // Extension is the authoritative gate; browser mimetype values for the
  // same format vary too much to rely on.
  cb(null, true);
};

const chatUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

/**
 * Runs multer and maps its errors to clean 400 JSON (mirrors the PDF/image
 * patterns used elsewhere, without depending on the global error handler).
 */
export const uploadChatFile = (req, res, next) => {
  chatUpload.single("file")(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File is too large (max 10 MB)."
          : err.message || "Upload failed.";
      return res.status(400).json({ success: false, message });
    }
    next();
  });
};
