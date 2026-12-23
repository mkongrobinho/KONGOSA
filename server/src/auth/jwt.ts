import jwt from "jsonwebtoken";

export type AuthTokenPayload = {
  sub: string;
  username: string;
};

export function signAuthToken(
  payload: AuthTokenPayload,
  secret: string,
  expiresIn: string,
): string {
  return jwt.sign(payload, secret, { expiresIn: expiresIn as jwt.SignOptions["expiresIn"] });
}

export function verifyAuthToken(token: string, secret: string): AuthTokenPayload {
  const decoded = jwt.verify(token, secret);
  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof (decoded as { sub?: unknown }).sub !== "string" ||
    typeof (decoded as { username?: unknown }).username !== "string"
  ) {
    throw new Error("Invalid token payload");
  }
  return {
    sub: (decoded as { sub: string }).sub,
    username: (decoded as { username: string }).username,
  };
}
