import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createPool } from "./db/pool.js";
import { runMigrations } from "./db/migrate.js";
import { logger } from "./util/logger.js";

async function main() {
  const config = loadConfig();
  if (config.nodeEnv !== "production") {
    await runMigrations(config.databaseUrl);
  }
  const db = createPool(config.databaseUrl);
  const app = createApp(db, config);

  const server = app.listen(config.port, () => {
    logger.info("server_started", { port: config.port });
  });

  const shutdown = async () => {
    server.close();
    await db.end();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : "startup failed";
  logger.error("startup_failed", { message });
  process.exit(1);
});
