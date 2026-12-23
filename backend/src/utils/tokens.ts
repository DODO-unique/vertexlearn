import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "../types/auth.js";

export function tokens(user: { id: string; roles: Role[] }) {
  return {
    accessToken: jwt.sign(user, env.jwtAccessSecret, { expiresIn: "15m" }),
    refreshToken: jwt.sign(user, env.jwtRefreshSecret, { expiresIn: "7d" }),
  };
}
