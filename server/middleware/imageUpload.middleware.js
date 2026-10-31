import multer from "multer";

// ==========================
// Reference-image upload for image-to-image (img2img)
// Files are held in memory as a Buffer and forwarded
// to the Pollinations edit endpoint — never written to disk here.
// ==========================

const imageUpload = multer({
  storage: multer.memoryStorage(),

  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      // Message is matched by the global error handler in app.js
      // (same pattern as the PDF upload filter).
      cb(new Error("Only image files are allowed."), false);
    }
  },

  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

export default imageUpload;
