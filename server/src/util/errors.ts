export type ErrorCode =
  | "validation"
  | "invalid_credentials"
  | "username_taken"
  | "unauthorized"
  | "not_found"
  | "rate_limited"
  | "server_error";

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly expose: boolean;

  constructor(status: number, code: ErrorCode, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.expose = true;
  }
}

export function validationError(message = "Invalid request") {
  return new AppError(400, "validation", message);
}

export function unauthorizedError(message = "Authentication required") {
  return new AppError(401, "unauthorized", message);
}

export function invalidCredentialsError() {
  return new AppError(401, "invalid_credentials", "Invalid username or password");
}

export function usernameTakenError() {
  return new AppError(409, "username_taken", "Username is already taken");
}
