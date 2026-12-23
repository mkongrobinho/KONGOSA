import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { createPool, closePool } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";
import { loadConfig } from "../src/config.js";
import type { Db } from "../src/db/pool.js";

function getTestDatabaseUrl(): string {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) {
    throw new Error(
      "DATABASE_URL_TEST is required for server tests (must point to a separate test database).",
    );
  }
  const lower = url.toLowerCase();
  if (!lower.includes("test")) {
    throw new Error(
      "DATABASE_URL_TEST must point to a dedicated test database (database name should include 'test'). Refusing to run.",
    );
  }
  if (process.env.DATABASE_URL && process.env.DATABASE_URL === url) {
    throw new Error("DATABASE_URL_TEST must not be the same as DATABASE_URL.");
  }
  return url;
}

describe("api", () => {
  let db: Db;
  let app: ReturnType<typeof createApp>;
  const dbUrl = getTestDatabaseUrl();
  const config = loadConfig({
    NODE_ENV: "test",
    DATABASE_URL: dbUrl,
    JWT_SECRET: "test-secret",
    JWT_EXPIRES_IN: "30d",
    CORS_ORIGIN: "http://localhost:5173",
  });

  beforeAll(async () => {
    await runMigrations(dbUrl);
    db = createPool(dbUrl);
    app = createApp(db, config);
  });

  beforeEach(async () => {
    await db.query("TRUNCATE TABLE users CASCADE");
  });

  afterAll(async () => {
    if (db) await closePool(db);
  });

  it("registers a user and returns token + user", async () => {
    const res = await request(app).post("/api/auth/register").send({
      username: "alice_1",
      displayName: "Alice",
      password: "password123",
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ username: "alice_1", displayName: "Alice" });
    expect(res.body.user.id).toEqual(expect.any(String));
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it("normalizes mixed-case username on register and login", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      username: "Mkong",
      displayName: "Mkong",
      password: "password123",
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.username).toBe("mkong");

    const login = await request(app).post("/api/auth/login").send({
      username: "MKONG",
      password: "password123",
    });
    expect(login.status).toBe(200);
    expect(login.body.user.username).toBe("mkong");
  });

  it("logs in an existing user", async () => {
    const app2 = createApp(db, config);
    await request(app2).post("/api/auth/register").send({
      username: "bob_2",
      displayName: "Bob",
      password: "password123",
    });

    const res = await request(app).post("/api/auth/login").send({
      username: "bob_2",
      password: "password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ username: "bob_2", displayName: "Bob" });
  });

  it("rejects wrong password with 401 invalid_credentials", async () => {
    await request(app).post("/api/auth/register").send({
      username: "carol_3",
      displayName: "Carol",
      password: "password123",
    });

    const res = await request(app).post("/api/auth/login").send({
      username: "carol_3",
      password: "wrong-password",
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: "invalid_credentials", message: "Invalid username or password" },
    });
  });

  it("rejects unknown user with same invalid_credentials error", async () => {
    const res = await request(app).post("/api/auth/login").send({
      username: "nobody_9",
      password: "password123",
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("invalid_credentials");
  });

  it("rejects duplicate username", async () => {
    const payload = { username: "dana_4", displayName: "Dana", password: "password123" };
    const first = await request(app).post("/api/auth/register").send(payload);
    expect(first.status).toBe(201);

    const res = await request(app).post("/api/auth/register").send(payload);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("username_taken");
  });

  it("returns validation errors for bad register/login input", async () => {
    const vApp = createApp(db, config);
    const badRegister = await request(vApp).post("/api/auth/register").send({
      username: "ab",
      displayName: "",
      password: "short",
    });
    expect(badRegister.status).toBe(400);
    expect(badRegister.body.error.code).toBe("validation");

    const badLogin = await request(vApp).post("/api/auth/login").send({
      username: "ok_name",
      password: "",
    });
    expect(badLogin.status).toBe(400);
    expect(badLogin.body.error.code).toBe("validation");
  });

  it("returns current user from /api/me and supports PATCH /api/me", async () => {
    const meApp = createApp(db, config);
    const reg = await request(meApp).post("/api/auth/register").send({
      username: "erin_5",
      displayName: "Erin",
      password: "password123",
    });

    const me = await request(meApp)
      .get("/api/me")
      .set("Authorization", `Bearer ${reg.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user).toMatchObject({ username: "erin_5", displayName: "Erin" });
    expect(Array.isArray(me.body.iceServers)).toBe(true);

    const patched = await request(meApp)
      .patch("/api/me")
      .set("Authorization", `Bearer ${reg.body.token}`)
      .send({ displayName: "Erin Updated" });
    expect(patched.status).toBe(200);
    expect(patched.body.user.displayName).toBe("Erin Updated");
  });

  it("rejects /api/me without auth and with invalid/expired JWT", async () => {
    const noAuth = await request(app).get("/api/me");
    expect(noAuth.status).toBe(401);
    expect(noAuth.body.error.code).toBe("unauthorized");

    const invalid = await request(app)
      .get("/api/me")
      .set("Authorization", "Bearer not-a-real-token");
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.code).toBe("unauthorized");

    const expired = jwt.sign(
      { sub: "00000000-0000-0000-0000-000000000000", username: "ghost" },
      config.jwtSecret,
      { expiresIn: -10 },
    );
    const expiredRes = await request(app).get("/api/me").set("Authorization", `Bearer ${expired}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe("unauthorized");
  });

  it("returns health ok when db is reachable", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("rate limits login after 10 attempts per IP", async () => {
    const app2 = createApp(db, config);
    for (let i = 0; i < 10; i++) {
      const res = await request(app2).post("/api/auth/login").send({
        username: "nouser",
        password: "password123",
      });
      expect(res.status).toBe(401);
    }
    const limited = await request(app2).post("/api/auth/login").send({
      username: "nouser",
      password: "password123",
    });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("rate_limited");
  });

  it("rate limits register after 5 attempts per IP", async () => {
    const app2 = createApp(db, config);
    for (let i = 0; i < 5; i++) {
      const res = await request(app2).post("/api/auth/register").send({
        username: `reg_${i}`,
        displayName: "User",
        password: "password123",
      });
      expect(res.status).toBe(201);
    }
    const limited = await request(app2).post("/api/auth/register").send({
      username: "reg_6",
      displayName: "User",
      password: "password123",
    });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("rate_limited");
  });
});




