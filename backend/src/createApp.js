import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { connectDb } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimits.js";
import { AppError } from "./utils/AppError.js";
import { parseClientOrigins } from "./config/clientOrigins.js";

/** Attach all middleware and routes to an existing Express instance. */
export function configureApp(app) {
  const origins = parseClientOrigins();

  app.use(helmet());
  app.use(
    cors({
      origin: origins.length === 1 ? origins[0] : origins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

  /** No DB required — useful when opening the API URL in a browser or uptime checks */
  app.get("/", (_req, res) => {
    res.json({ ok: true, service: "smart-tasks-api" });
  });
  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  let dbPromise;
  const requireDb = async (_req, _res, next) => {
    try {
      if (!dbPromise) dbPromise = connectDb();
      await dbPromise;
      next();
    } catch (e) {
      next(e);
    }
  };

  app.use("/api", requireDb);
  app.use("/api/auth", authRoutes);
  app.use("/api/tasks", apiLimiter, taskRoutes);

  app.use((_req, _res, next) => {
    next(new AppError("Not found", 404));
  });

  app.use(errorHandler);
}

export function createApp() {
  const app = express();
  configureApp(app);
  return app;
}
