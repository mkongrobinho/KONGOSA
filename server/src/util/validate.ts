import { z } from "zod";
import { validationError } from "./errors.js";

const usernamePattern = /^[a-z0-9_]+$/;

export const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(24)
  .transform((v) => v.toLowerCase())
  .refine((v) => usernamePattern.test(v), {
    message: "Username may contain only lowercase letters, numbers, and underscores",
  });

export const displayNameSchema = z.string().trim().min(1).max(40);

export const passwordSchema = z.string().min(8).max(200);

export const registerSchema = z.object({
  username: usernameSchema,
  displayName: displayNameSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(200),
});

export const patchMeSchema = z.object({
  displayName: displayNameSchema,
});

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const first = result.error.issues[0];
    const message = first?.message || "Invalid request";
    throw validationError(message);
  }
  return result.data;
}
