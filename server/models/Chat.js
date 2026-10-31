import mongoose from "mongoose";

// ==========================
// Embedded message
// Existing documents (role + text only) remain valid: every new field is
// optional with a default, so no migration is required.
// ==========================
const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, trim: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    // Authenticated path (never a public static URL)
    url: { type: String, required: true },
    // Processing state: pending -> ready | failed
    status: { type: String, enum: ["pending", "ready", "failed"], default: "ready" },
    // Extracted text / analysis summary kept server-side for context reuse
    excerpt: { type: String, default: "" },
    error: { type: String, default: "" },
    // FastAPI Data Analyzer dataset id (CSV/XLSX) for follow-up analysis
    datasetId: { type: String, default: "" },
  },
  { _id: false }
);

const citationSchema = new mongoose.Schema(
  {
    title: { type: String, default: "" },
    url: { type: String, default: "" },
    snippet: { type: String, default: "" },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    // Stable id for message-level operations (edit/regenerate/feedback).
    // Optional: legacy messages without one get it lazily on next write.
    msgId: { type: String },

    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },

    text: {
      type: String,
      default: "",
      trim: true,
      // Streaming placeholders ("") and failed/stopped partials may be empty;
      // user messages are validated non-empty in the controller. Mongoose's
      // plain `required: true` rejects empty strings, which would break the
      // pre-streaming placeholder.
      required: function () {
        return this.status === "complete";
      },
    },

    attachments: { type: [attachmentSchema], default: [] },

    model: { type: String, default: "" },

    // complete | streaming | stopped | failed
    status: { type: String, default: "complete" },

    citations: { type: [citationSchema], default: [] },

    // Tools executed while generating this reply (name + outcome)
    toolEvents: {
      type: [new mongoose.Schema({ name: { type: String }, ok: { type: Boolean } }, { _id: false })],
      default: [],
    },

    feedback: { type: String, enum: ["up", "down"], default: null },
  },
  {
    _id: false,
    timestamps: true,
  }
);

const chatSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      default: "New Chat",
      trim: true,
      maxlength: 120,
    },

    messages: {
      type: [messageSchema],
      default: [],
    },

    // ---- conversation management (all additive) ----
    archived: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    temporary: { type: Boolean, default: false },

    // Set when this chat was branched from another conversation
    branchOf: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", default: null },

    // Free-form conversation metadata (model, counts, ...)
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
  }
);

// Conversation list for a user: pinned first, then recency
chatSchema.index({ user: 1, pinned: -1, updatedAt: -1 });
// Archive view
chatSchema.index({ user: 1, archived: 1, updatedAt: -1 });

export default mongoose.model("Chat", chatSchema);
