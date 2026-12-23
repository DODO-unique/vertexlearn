import type { RequestHandler } from "express";
import { incrementExpiringCounter } from "../repository/redis.repository.js";

const windowSeconds = 60;
const limit = 10;

export const authRateLimit: RequestHandler = (req, res, next) => {
  void (async () => {
    const identity = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const { count, ttlSeconds } = await incrementExpiringCounter(
      `vertexlearn:rate-limit:auth:${identity}`,
      windowSeconds,
    );
    const remaining = Math.max(0, limit - count);
    const reset = Math.max(0, ttlSeconds);

    res.setHeader("RateLimit-Policy", `${limit};w=${windowSeconds}`);
    res.setHeader("RateLimit-Limit", String(limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(reset));

    if (count > limit) {
      res.setHeader("Retry-After", String(reset));
      res.status(429).json({
        message: "Too many requests, please try again later.",
      });
      return;
    }

    next();
  })().catch(next);
};
