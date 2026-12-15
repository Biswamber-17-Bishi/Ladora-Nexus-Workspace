import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    prompt: {
      type: String,
      required: true,
      trim: true,
    },

    enhancedPrompt: {
      type: String,
      default: "",
    },

    style: {
      type: String,
      default: "Realistic",
    },

    aspectRatio: {
      type: String,
      enum: ["1:1", "16:9", "9:16", "4:3"],
      default: "1:1",
    },

    imageUrl: {
      type: String,
      required: true,
    },

    provider: {
      type: String,
      default: "Pollinations",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Image", imageSchema);