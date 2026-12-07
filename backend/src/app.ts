import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { createAuthRouter } from "./modules/auth/auth.routes.js";
import { createGameRouter } from "./modules/game/game.routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.ALLOWED_ORIGINS.includes("*") ? true : env.ALLOWED_ORIGINS,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "alibi-backend", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", createAuthRouter());
  app.use("/api/matches", createGameRouter());

  return app;
}
