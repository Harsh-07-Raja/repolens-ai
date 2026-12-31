import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { prisma, redis } from "./lib/db.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { reposRouter } from "./modules/repos/repos.routes.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const redisPong = await redis.ping();
    res.json({
      status: "ok",
      services: {
        postgres: "up",
        redis: redisPong === "PONG" ? "up" : "degraded",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: "error",
      message: err instanceof Error ? err.message : "Healthcheck failed",
    });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/repos", reposRouter);

// Week 2–3 Route Mounts:
// app.use("/api/webhooks", webhooksRouter);
// app.use("/api/chat", chatRouter);

app.listen(env.PORT, () => {
  console.log(`RepoLens API running on http://localhost:${env.PORT}`);
});
