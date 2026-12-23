import type { NextFunction, Request, Response } from "express";
import type { AuthRequest } from "../types/auth.js";

export const asyncRoute =
  (fn: (req: AuthRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    void fn(req as AuthRequest, res).catch(next);
