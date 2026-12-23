import express from "express";
import cors from "cors";
import type { Db } from "./db/pool.js";
import type { Config } from "./config.js";
import { createAuthRouter } from "./routes/auth.js";
import { createMeRouter } from "./routes/me.js";
import { createHealthRouter } from "./routes/health.js";
import { createAuthMiddleware } from "./auth/middleware.js";
import { AppError } from "./util/errors.js";
import { logger } from "./util/logger.js";

export function createApp(db: Db, config: Config) {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: false,
    }),
  );
  app.use(express.json({ limit: "64kb" }));

  app.use("/api/health", createHealthRouter(db));
  app.use("/api/auth", createAuthRouter(db, config));
  app.use("/api/me", createAuthMiddleware(config.jwtSecret), createMeRouter(db));

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: { code: "not_found", message: "Not found" } });
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({
        error: { code: err.code, message: err.message },
      });
    }

    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      return res.status(409).json({
        error: { code: "username_taken", message: "Username is already taken" },
      });
    }

    logger.error("request_error", {
      message: err instanceof Error ? err.message : "unknown error",
    });
    return res.status(500).json({
      error: { code: "server_error", message: "Something went wrong" },
    });
  });

  return app;
}
