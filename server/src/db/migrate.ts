import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPool } from "./pool.js";
import { loadConfig } from "../config.js";
import { logger } from "../util/logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(databaseUrl: string, migrationsDir?: string) {
  const dir = migrationsDir ?? path.resolve(__dirname, "../../migrations");
  const pool = createPool(databaseUrl);
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(70421001)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const files = (await fs.readdir(dir))
      .filter((f) => f.endsWith(".sql"))
      .sort((a, b) => a.localeCompare(b));

    for (const file of files) {
      const existing = await client.query(
        "SELECT 1 FROM schema_migrations WHERE filename = $1",
        [file],
      );
      if (existing.rowCount && existing.rowCount > 0) continue;

      const sql = await fs.readFile(path.join(dir, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
        await client.query("COMMIT");
        logger.info("migration_applied", { file });
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock(70421001)");
    } finally {
      client.release();
      await pool.end();
    }
  }
}

async function main() {
  const config = loadConfig();
  await runMigrations(config.databaseUrl);
  logger.info("migrations_complete");
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  main().catch((err) => {
    const message = err instanceof Error ? err.message : "migration failed";
    logger.error("migration_failed", { message });
    process.exit(1);
  });
}
