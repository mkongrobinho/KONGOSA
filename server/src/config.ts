import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env for local/dev workflows. Do not print or log env values.
// 1) Repo root when running commands from server/ (cwd = server).
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });
// 2) Repo root relative to this file (works from source and built layouts).
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
// 3) Current working directory fallback.
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1).optional(),
  JWT_EXPIRES_IN: z.string().min(1).default("30d"),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
  UPLOAD_DIR: z.string().min(1).default("./uploads"),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().default(25),
});

export type Config = {
  nodeEnv: "development" | "test" | "production";
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
  uploadDir: string;
  maxUploadMb: number;
};

export function loadConfig(overrides?: Partial<Record<string, string | undefined>>): Config {
  const source = { ...process.env, ...overrides };
  const parsed = envSchema.parse(source);
  const jwtSecret = parsed.JWT_SECRET;
  if (parsed.NODE_ENV === "production" && !jwtSecret) {
    throw new Error("JWT_SECRET is required in production");
  }
  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    databaseUrl: parsed.DATABASE_URL,
    jwtSecret: jwtSecret ?? "dev-only-insecure-secret",
    jwtExpiresIn: parsed.JWT_EXPIRES_IN,
    corsOrigin: parsed.CORS_ORIGIN,
    uploadDir: parsed.UPLOAD_DIR,
    maxUploadMb: parsed.MAX_UPLOAD_MB,
  };
}
