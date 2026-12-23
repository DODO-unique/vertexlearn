import app from "./app.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import { env } from "./config/env.js";

async function startServer() {
  await connectRedis();
  const server = app.listen(env.port, () =>
    console.log(`VertexLearn API listening on :${env.port}`),
  );

  const shutdown = () => {
    server.close(() => {
      void disconnectRedis().catch((error: unknown) => {
        console.error("Failed to disconnect from Redis:", error);
      });
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

void startServer().catch((error: unknown) => {
  console.error("Failed to start VertexLearn API:", error);
  process.exitCode = 1;
});
