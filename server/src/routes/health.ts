import { Router } from "express";
import type { Db } from "../db/pool.js";

export function createHealthRouter(db: Db) {
  const router = Router();
  router.get("/", async (_req, res) => {
    try {
      await db.query("SELECT 1");
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ status: "error" });
    }
  });
  return router;
}
