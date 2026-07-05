import jwt from "jsonwebtoken";

export const AUTH_COOKIE_NAME = "ap_session";
const SESSION_MAX_AGE_SECONDS = 2 * 60 * 60; // 2 horas, igual que MSL

export type AuthTokenPayload = {
  sub: number;
  username: string;
  isAdmin: boolean;
};

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Falta JWT_SECRET en .env");
  }
  return secret;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, jwtSecret(), { expiresIn: SESSION_MAX_AGE_SECONDS });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, jwtSecret()) as unknown as AuthTokenPayload;
}

export function authCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? "none" : "lax") as "none" | "lax",
    maxAge: SESSION_MAX_AGE_SECONDS * 1000,
    path: "/",
  };
}
