import "dotenv/config";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set");
}

export const env = {
  databaseUrl,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "dev-access-secret-change-me",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret-change-me",
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173",
  port: Number(process.env.PORT ?? 4000),
};
