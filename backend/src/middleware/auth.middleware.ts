import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { extractBearerToken } from "../lib/utils.js";
import type { JwtPayload, PublicUser } from "../types/index.js";

const JWT_ERROR_NAMES = new Set([
  "JsonWebTokenError",
  "TokenExpiredError",
  "NotBeforeError",
]);

export const protectRoute = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500).json({ message: "Server configuration error" });
      return;
    }

    const cookieToken =
      typeof req.cookies?.jwt === "string" ? req.cookies.jwt : null;
    const token = cookieToken || extractBearerToken(req.headers.authorization);

    if (!token) {
      res.status(401).json({ message: "Unauthorized - No Token Provided" });
      return;
    }

    const decoded = jwt.verify(token, secret) as JwtPayload;

    if (!decoded?.userId) {
      res.status(401).json({ message: "Unauthorized - Invalid Token" });
      return;
    }

    const user = await User.findById(decoded.userId)
      .select("-password")
      .lean<PublicUser>();

    if (!user) {
      res.status(404).json({ message: "User Not Found" });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof Error && JWT_ERROR_NAMES.has(error.name)) {
      res
        .status(401)
        .json({ message: "Unauthorized - Invalid or Expired Token" });
      return;
    }

    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in protectRoute middleware", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
