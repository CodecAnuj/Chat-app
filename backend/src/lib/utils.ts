import jwt from "jsonwebtoken";
import type { CookieOptions, Response } from "express";

type SameSiteMode = "strict" | "lax" | "none";

const ALLOWED_SAME_SITE = new Set<SameSiteMode>(["strict", "lax", "none"]);

export const getAllowedOrigins = (): string[] => {
  const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configuredOrigins.length > 0) {
    return process.env.NODE_ENV !== "production"
      ? Array.from(new Set([...configuredOrigins, "http://localhost:5173"]))
      : configuredOrigins;
  }

  return ["http://localhost:5173"];
};

export const getCookieOptions = (): CookieOptions => {
  const configuredSameSite = process.env.COOKIE_SAME_SITE?.toLowerCase();
  const sameSite: SameSiteMode =
    configuredSameSite && ALLOWED_SAME_SITE.has(configuredSameSite as SameSiteMode)
      ? (configuredSameSite as SameSiteMode)
      : "strict";
  const secure =
    sameSite === "none" || process.env.NODE_ENV === "production";

  return {
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days MS
    httpOnly: true, // prevent XSS attacks
    sameSite, // configurable via COOKIE_SAME_SITE for cross-origin setups
    secure,
  };
};

export const generateToken = (userId: string, res: Response): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is missing");
  }

  const token = jwt.sign({ userId }, secret, {
    expiresIn: "7d",
  });

  res.cookie("jwt", token, getCookieOptions());

  return token;
};

export const extractBearerToken = (authHeader?: string): string | null => {
  if (!authHeader || typeof authHeader !== "string") return null;
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
};

export const parseCookies = (
  cookieHeader = ""
): Record<string, string> => {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawValue = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }

  return cookies;
};
