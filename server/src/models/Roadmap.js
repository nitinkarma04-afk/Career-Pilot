const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  taskId: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String },
  category: {
    type: String,
    enum: [
      "DSA",
      "Core Tech",
      "System Design",
      "Resume",
      "Interview",
      "Projects",
    ],
    default: "Core Tech",
  },
  priority: {
    type: String,
    enum: ["High", "Medium", "Low"],
    default: "Medium",
  },
  estimatedTime: { type: String, default: "3 hours" },
  status: {
    type: String,
    enum: ["pending", "in_progress", "completed"],
    default: "pending",
  },
  completionPercentage: { type: Number, default: 0 },
});

const weekSchema = new mongoose.Schema({
  weekNumber: { type: Number, required: true },
  title: { type: String, required: true },
  description: { type: String },
  status: {
    type: String,
    enum: ["locked", "in_progress", "completed"],
    default: "locked",
  },
  tasks: [taskSchema],
});

const roadmapSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    targetRole: { type: String, required: true },
    overallProgress: { type: Number, default: 0 },
    weeks: [weekSchema],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Roadmap", roadmapSchema);
