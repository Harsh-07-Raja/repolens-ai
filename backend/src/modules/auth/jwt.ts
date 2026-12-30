import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";

export interface AuthJwtPayload {
  userId: string;
  githubId: string;
  username: string;
}

export const AUTH_COOKIE_NAME = "repolens_token";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const authCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  maxAge: TOKEN_TTL_SECONDS * 1000,
  path: "/",
};

export function signAuthToken(payload: AuthJwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: TOKEN_TTL_SECONDS,
  });
}

export function verifyAuthToken(token: string): AuthJwtPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.userId !== "string" ||
    typeof decoded.githubId !== "string" ||
    typeof decoded.username !== "string"
  ) {
    throw new Error("Invalid JWT payload");
  }

  return {
    userId: decoded.userId,
    githubId: decoded.githubId,
    username: decoded.username,
  };
}
