import { TaskActivity } from "../models/TaskActivity.js";

export async function logTaskActivity({ taskId, actorId, action, details }) {
  return TaskActivity.create({
    task: taskId,
    actor: actorId,
    action,
    details: details ?? null,
  });
}

export async function listActivitiesForTask(taskId, { page = 1, limit = 20 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    TaskActivity.find({ task: taskId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("actor", "name email role")
      .lean(),
    TaskActivity.countDocuments({ task: taskId }),
  ]);

  return {
    items,
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: Math.ceil(total / safeLimit) || 1,
  };
}
