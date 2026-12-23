import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

function hasErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof z.ZodError)
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: error.issues[0]?.message ?? "Invalid request",
      },
    });
  if (hasErrorCode(error, "P2002"))
    return res.status(409).json({
      error: {
        code: "CONFLICT",
        message: "A record with those values already exists",
      },
    });
  console.error(error);
  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  });
}
