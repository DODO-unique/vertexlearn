import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import {
  findUserByEmail,
  findUserProfile,
  registerStudent,
  rolesFor,
} from "../repository/user.repository.js";
import { asyncRoute } from "../utils/async-route.js";
import { scalar } from "../utils/scalar.js";
import { tokens } from "../utils/tokens.js";
import { credentialsSchema, loginSchema } from "../schema/auth.schema.js";
import type { Role } from "../types/auth.js";

export const register = asyncRoute(async (req, res) => {
  const input = credentialsSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const created = await registerStudent({
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    passwordHash,
  });
  const user = { id: created.id, roles: ["student"] as Role[] };
  res.status(201).json({
    user: { ...created, roles: user.roles },
    ...tokens(user),
  });
});

export const login = asyncRoute(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await findUserByEmail(input.email.toLowerCase());
  if (
    !user ||
    !user.is_active ||
    !(await bcrypt.compare(input.password, user.password_hash))
  )
    return res.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      },
    });

  const roles = await rolesFor(user.id);
  const identity = { id: user.id, roles };
  res.json({
    user: { id: user.id, fullName: user.full_name, email: user.email, roles },
    ...tokens(identity),
  });
});

export const refresh = (req: Request, res: Response) => {
  try {
    const u = jwt.verify(req.body.refreshToken, env.jwtRefreshSecret) as {
      id: string;
      roles: Role[];
    };
    res.json(tokens(u));
  } catch {
    res
      .status(401)
      .json({
        error: { code: "UNAUTHORIZED", message: "Invalid refresh token" },
      });
  }
};

export const logout = (_req: Request, res: Response) => res.status(204).end();

export const me = asyncRoute(async (req, res) => {
  const user = await findUserProfile(req.user!.id);
  if (!user)
    return res.status(404).json({
      error: { code: "NOT_FOUND", message: "User not found" },
    });
  res.json({ ...scalar(user), roles: req.user!.roles });
});
