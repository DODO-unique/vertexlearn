import "dotenv/config";
import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error("REDIS_URL must be set");
}

export const redisClient = createClient({ url: redisUrl });

redisClient.on("error", (error) => {
  console.error("Redis client error:", error);
});

let connectionPromise: Promise<void> | undefined;


export function connectRedis() {
  if (redisClient.isReady) return Promise.resolve();

  connectionPromise ??= redisClient.connect().then(
    () => undefined,
    (error: unknown) => {
      connectionPromise = undefined;
      throw error;
    },
  );
  return connectionPromise;
}

export async function disconnectRedis() {
  if (redisClient.isOpen) await redisClient.quit();
}
