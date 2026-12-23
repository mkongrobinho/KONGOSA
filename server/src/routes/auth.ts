import { Router } from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import type { Db } from "../db/pool.js";
import { hashPassword, verifyPassword } from "../auth/password.js";
import { signAuthToken } from "../auth/jwt.js";
import { invalidCredentialsError, usernameTakenError } from "../util/errors.js";
import { parseBody, registerSchema, loginSchema } from "../util/validate.js";
import type { Config } from "../config.js";

type UserRow = {
  id: string;
  username: string;
  display_name: string;
  password_hash: string;
};

function toUser(row: Pick<UserRow, "id" | "username" | "display_name">) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
  };
}

export function createAuthRouter(db: Db, config: Config) {
  const router = Router();

  const registerLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ""),
    message: { error: { code: "rate_limited", message: "Too many registration attempts. Try again later." } },
  });

  const loginLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ""),
    message: { error: { code: "rate_limited", message: "Too many login attempts. Try again later." } },
  });

  router.post("/register", registerLimit, async (req, res, next) => {
    try {
      const body = parseBody(registerSchema, req.body);
      const username = body.username;
      const displayName = body.displayName.trim();
      const passwordHash = await hashPassword(body.password);

      const result = await db.query<UserRow>(
        `INSERT INTO users (username, display_name, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, username, display_name, password_hash`,
        [username, displayName, passwordHash],
      );
      const row = result.rows[0];
      const token = signAuthToken(
        { sub: row.id, username: row.username },
        config.jwtSecret,
        config.jwtExpiresIn,
      );
      res.status(201).json({ token, user: toUser(row) });
    } catch (err) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        return next(usernameTakenError());
      }
      return next(err);
    }
  });

  router.post("/login", loginLimit, async (req, res, next) => {
    try {
      const body = parseBody(loginSchema, req.body);
      const username = body.username;
      const result = await db.query<UserRow>(
        `SELECT id, username, display_name, password_hash
         FROM users WHERE username = $1`,
        [username],
      );
      const row = result.rows[0];
      // Same error for unknown user and wrong password.
      // Use a valid hash when user is missing to keep timing closer.
      const hashForCompare =
        row?.password_hash ?? "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
      const ok = await verifyPassword(body.password, hashForCompare);
      if (!row || !ok) {
        return next(invalidCredentialsError());
      }
      const token = signAuthToken(
        { sub: row.id, username: row.username },
        config.jwtSecret,
        config.jwtExpiresIn,
      );
      res.status(200).json({ token, user: toUser(row) });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
