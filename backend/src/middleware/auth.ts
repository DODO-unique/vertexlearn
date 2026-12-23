import type { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { AuthRequest, Role } from "../types/auth.js";

export function auth(req: AuthRequest, res: Response, next: NextFunction) {
  const value = req.header("authorization");
  if (!value?.startsWith("Bearer "))
    return res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "Missing bearer token" },
    });
  try {
    req.user = jwt.verify(value.slice(7), env.jwtAccessSecret) as {
      id: string;
      roles: Role[];
    };
    next();
  } catch {
    res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "Invalid or expired token" },
    });
  }
}

export const allow =
  (...roles: Role[]) =>
  (req: AuthRequest, res: Response, next: NextFunction) =>
    req.user?.roles.some((role) => roles.includes(role))
      ? next()
      : res.status(403).json({
          error: { code: "FORBIDDEN", message: "Insufficient permissions" },
        });
