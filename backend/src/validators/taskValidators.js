import { body, param, query, validationResult } from "express-validator";
import { TASK_PRIORITIES, TASK_STATUSES } from "../models/Task.js";

export const createTaskRules = [
  body("title").trim().notEmpty().isLength({ max: 200 }),
  body("description").optional().isString().isLength({ max: 5000 }),
  body("status").optional().isIn(TASK_STATUSES),
  body("priority").optional().isIn(TASK_PRIORITIES),
];

export const updateTaskRules = [
  param("id").isMongoId(),
  body("title").optional().trim().notEmpty().isLength({ max: 200 }),
  body("description").optional().isString().isLength({ max: 5000 }),
  body("status").optional().isIn(TASK_STATUSES),
  body("priority").optional().isIn(TASK_PRIORITIES),
];

export const idParamRule = [param("id").isMongoId()];

export const listQueryRules = [
  query("status").optional().isIn(TASK_STATUSES),
  query("priority").optional().isIn(TASK_PRIORITIES),
  query("sort").optional().isIn(["createdAt", "updatedAt", "priority", "title", "status"]),
  query("order").optional().isIn(["asc", "desc"]),
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 100 }),
];

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => e.msg),
    });
  }
  next();
}
