import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { Server as SocketServer } from "socket.io";
import { env } from "./config/env.js";
import { createAuthRouter } from "./modules/auth/auth.routes.js";
import { createGameRouter } from "./modules/game/game.routes.js";

export function createApp(io?: SocketServer) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.allowedOriginsList,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "64kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "alibi-backend", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", createAuthRouter());
  app.use("/api/game", createGameRouter(io));

  return app;
}
