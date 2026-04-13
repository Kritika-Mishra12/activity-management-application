import mongoose from "mongoose";

const taskActivitySchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

taskActivitySchema.index({ task: 1, createdAt: -1 });

export const TaskActivity =
  mongoose.models.TaskActivity ||
  mongoose.model("TaskActivity", taskActivitySchema);
