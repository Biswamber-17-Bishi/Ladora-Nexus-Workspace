import mongoose from "mongoose";

/**
 * Per-user AI Chat personalization settings.
 *
 * Kept in its own collection so the User/auth model is untouched.
 * Every field is optional with a default: existing users simply have no
 * document until they save settings once (no migration required).
 */
const chatSettingsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    // Default response style preselected in the composer for new chats
    defaultStyle: {
      type: String,
      enum: ["standard", "concise", "detailed", "friendly"],
      default: "standard",
    },
    // Free-text guidance appended to the system instruction on every
    // generation (tone, persona, formatting preferences, name to use...)
    customInstructions: {
      type: String,
      default: "",
      maxlength: 1000,
      trim: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("ChatSettings", chatSettingsSchema);
