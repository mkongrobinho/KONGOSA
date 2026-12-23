import { Router } from "express";
import type { Db } from "../db/pool.js";
import { unauthorizedError } from "../util/errors.js";
import { parseBody, patchMeSchema } from "../util/validate.js";
import type { AuthedRequest } from "../auth/middleware.js";

type UserRow = { id: string; username: string; display_name: string };

function toUser(row: UserRow) {
  return { id: row.id, username: row.username, displayName: row.display_name };
}

export function createMeRouter(db: Db) {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      const { id } = (req as AuthedRequest).user;
      const result = await db.query<UserRow>(
        "SELECT id, username, display_name FROM users WHERE id = $1",
        [id],
      );
      const row = result.rows[0];
      if (!row) return next(unauthorizedError("Invalid or expired token"));
      // Phase 1: no TURN configured yet. iceServers is returned per contract;
      // Phase 6 will populate short-lived TURN credentials.
      res.json({ user: toUser(row), iceServers: [] });
    } catch (err) {
      return next(err);
    }
  });

  router.patch("/", async (req, res, next) => {
    try {
      const { id } = (req as AuthedRequest).user;
      const body = parseBody(patchMeSchema, req.body);
      const result = await db.query<UserRow>(
        `UPDATE users SET display_name = $2 WHERE id = $1
         RETURNING id, username, display_name`,
        [id, body.displayName.trim()],
      );
      const row = result.rows[0];
      if (!row) return next(unauthorizedError("Invalid or expired token"));
      res.json({ user: toUser(row) });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
