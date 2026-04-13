import { Task } from "../models/Task.js";
import { AppError } from "../utils/AppError.js";
import { logTaskActivity, listActivitiesForTask } from "../services/activityService.js";
import { broadcastTaskEvent } from "../socket/io.js";

function baseFilter(user) {
  if (user.role === "admin") {
    return {};
  }
  return { createdBy: user.id };
}

async function findTaskForUser(taskId, user) {
  const filter = { _id: taskId, ...baseFilter(user) };
  const task = await Task.findOne(filter);
  if (task) return task;
  if (user.role === "admin") {
    return Task.findById(taskId);
  }
  return null;
}

export async function listTasks(req, res, next) {
  try {
    const {
      status,
      priority,
      sort = "createdAt",
      order = "desc",
      page = "1",
      limit = "10",
    } = req.query;

    const filter = { ...baseFilter(req.user) };
    if (status && ["todo", "in_progress", "done"].includes(status)) {
      filter.status = status;
    }
    if (priority && ["low", "medium", "high"].includes(priority)) {
      filter.priority = priority;
    }

    const allowedSort = ["createdAt", "updatedAt", "priority", "title", "status"];
    const sortField = allowedSort.includes(sort) ? sort : "createdAt";
    const sortDir = order === "asc" ? 1 : -1;

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (safePage - 1) * safeLimit;

    const [items, total] = await Promise.all([
      Task.find(filter)
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(safeLimit)
        .populate("createdBy", "name email")
        .lean(),
      Task.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: items,
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit) || 1,
    });
  } catch (e) {
    next(e);
  }
}

export async function getTask(req, res, next) {
  try {
    const task = await findTaskForUser(req.params.id, req.user);
    if (!task) {
      throw new AppError("Task not found", 404);
    }
    await task.populate("createdBy", "name email");
    res.json({ success: true, data: task });
  } catch (e) {
    next(e);
  }
}

export async function createTask(req, res, next) {
  try {
    const { title, description, status, priority } = req.body;
    const task = await Task.create({
      title,
      description: description ?? "",
      status: status || "todo",
      priority: priority || "medium",
      createdBy: req.user.id,
    });
    await logTaskActivity({
      taskId: task._id,
      actorId: req.user.id,
      action: "created",
      details: { title: task.title },
    });
    await task.populate("createdBy", "name email");
    broadcastTaskEvent("task:created", { task: task.toObject() });
    res.status(201).json({ success: true, data: task });
  } catch (e) {
    next(e);
  }
}

export async function updateTask(req, res, next) {
  try {
    const task = await findTaskForUser(req.params.id, req.user);
    if (!task) {
      throw new AppError("Task not found", 404);
    }

    const updates = {};
    const changes = [];
    const allowed = ["title", "description", "status", "priority"];

    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        const prev = task[key];
        const nextVal = req.body[key];
        if (prev !== nextVal) {
          updates[key] = nextVal;
          changes.push({ field: key, from: prev, to: nextVal });
        }
      }
    }

    if (Object.keys(updates).length === 0) {
      await task.populate("createdBy", "name email");
      return res.json({ success: true, data: task });
    }

    Object.assign(task, updates);
    await task.save();
    await logTaskActivity({
      taskId: task._id,
      actorId: req.user.id,
      action: "updated",
      details: { changes },
    });
    await task.populate("createdBy", "name email");
    broadcastTaskEvent("task:updated", { task: task.toObject() });
    res.json({ success: true, data: task });
  } catch (e) {
    next(e);
  }
}

export async function deleteTask(req, res, next) {
  try {
    const task = await findTaskForUser(req.params.id, req.user);
    if (!task) {
      throw new AppError("Task not found", 404);
    }
    const id = task._id.toString();
    const title = task.title;
    await logTaskActivity({
      taskId: task._id,
      actorId: req.user.id,
      action: "deleted",
      details: { title },
    });
    await task.deleteOne();
    broadcastTaskEvent("task:deleted", { taskId: id });
    res.json({ success: true, message: "Task deleted" });
  } catch (e) {
    next(e);
  }
}

export async function getTaskActivities(req, res, next) {
  try {
    const task = await findTaskForUser(req.params.id, req.user);
    if (!task) {
      throw new AppError("Task not found", 404);
    }
    const result = await listActivitiesForTask(task._id, {
      page: req.query.page,
      limit: req.query.limit,
    });
    res.json({ success: true, ...result });
  } catch (e) {
    next(e);
  }
}
