import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import { authRateLimit } from "./middleware/redis-rate-limit.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.frontendOrigin }));
app.use(express.json({ limit: "2mb" }));
app.use(morgan("combined"));
app.use("/api/v1/auth", authRateLimit);

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/v1", routes);
app.use(errorHandler);

export default app;
