import mongoose from "mongoose";

const translationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    sourceLanguage: {
      type: String,
      default: "auto",
    },

    targetLanguage: {
      type: String,
      required: true,
    },

    originalText: {
      type: String,
      required: true,
      trim: true,
    },

    translatedText: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Translation", translationSchema);