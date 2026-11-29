import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

const thumbnailSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: randomUUID,
    },
    style_name: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "generating", "uploaded", "failed"],
      default: "pending",
    },
    imagekit_url: {
      type: String,
      default: null,
    },
    error_message: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: false,
    },
  },
);

const jobSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: randomUUID,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    num_thumbnails: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    headshot_url: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
    error_message: {
      type: String,
      default: null,
    },
    thumbnails: {
      type: [thumbnailSchema],
      default: [],
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
);

export default mongoose.model("Job", jobSchema);
