// models/Flow.js
const mongoose = require("mongoose");

const flowSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      default: "Untitled Flow",
      trim: true,
    },

    // Flow trigger message
    trigger: {
      type: String,
      default: "",
      trim: true,
    },

    // Flow description shown in library
    description: {
      type: String,
      default: "",
      trim: true,
    },

    // Thumbnail image URL
    thumbnail: {
      type: String,
      default: "",
    },

    nodes: {
      type: Array,
      default: [],
    },

    edges: {
      type: Array,
      default: [],
    },

    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: false,
    },

    webhookUrl: {
      type: String,
      default: "",
    },

    metadata: {
      lastExported: Date,
      validationWarnings: {
        type: [String],
        default: [],
      },
    },
  },
  {
    timestamps: true,
  }
);

// Optional: prevent duplicate triggers per admin
flowSchema.index(
  {
    adminId: 1,
    trigger: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      trigger: { $ne: "" },
    },
  }
);

module.exports = mongoose.model("Flow", flowSchema);