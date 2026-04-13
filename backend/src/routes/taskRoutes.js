import { Router } from "express";
import * as tasks from "../controllers/taskController.js";
import { requireAuth } from "../middleware/auth.js";
import {
  createTaskRules,
  idParamRule,
  listQueryRules,
  updateTaskRules,
  validate,
} from "../validators/taskValidators.js";

const r = Router();

r.use(requireAuth);

r.get("/", listQueryRules, validate, tasks.listTasks);
r.get("/:id/activities", idParamRule, validate, tasks.getTaskActivities);
r.get("/:id", idParamRule, validate, tasks.getTask);
r.post("/", createTaskRules, validate, tasks.createTask);
r.patch("/:id", updateTaskRules, validate, tasks.updateTask);
r.delete("/:id", idParamRule, validate, tasks.deleteTask);

export default r;
