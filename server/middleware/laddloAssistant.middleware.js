import multer from "multer";

/**
 * One optional screenshot/image for the Laddlo guide.
 *
 * Held in memory because it is sent straight to Gemini and never needs to be
 * stored. The controller validates real file signatures as well as MIME type.
 */
const assistantImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }

    return cb(new Error("Only PNG, JPG, WEBP or GIF images are supported."), false);
  },
});

export const uploadAssistantImage = (req, res, next) => {
  assistantImage.single("image")(req, res, (error) => {
    if (!error) return next();

    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "That image is larger than 6 MB. Please choose a smaller screenshot."
        : error.message || "Could not read that image.";

    return res.status(400).json({ success: false, message });
  });
};

/**
 * Verify the bytes behind an image MIME type. Extensions and MIME headers are
 * attacker-controlled, so neither is sufficient on its own.
 */
export const detectImageType = (buffer) => {
  if (!buffer || buffer.length < 12) return "";

  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  const gif = buffer.toString("ascii", 0, 6);
  if (gif === "GIF87a" || gif === "GIF89a") {
    return "image/gif";
  }

  return "";
};
