import type { NextFunction, Request, Response } from "express";
import { unauthorizedError } from "../util/errors.js";
import { verifyAuthToken } from "./jwt.js";

export type AuthedRequest = Request & {
  user: { id: string; username: string };
};

export function createAuthMiddleware(jwtSecret: string) {
  return function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const header = req.header("authorization");
    if (!header || !header.startsWith("Bearer ")) {
      return next(unauthorizedError());
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) return next(unauthorizedError());
    try {
      const payload = verifyAuthToken(token, jwtSecret);
      (req as AuthedRequest).user = { id: payload.sub, username: payload.username };
      return next();
    } catch {
      return next(unauthorizedError("Invalid or expired token"));
    }
  };
}
