import http from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { verifyAccessToken } from "./modules/auth/auth.service.js";
import { serializeMatchForPlayer } from "./modules/game/game.engine.js";
import { matchCoordinator } from "./modules/game/match.store.js";

const httpServer = http.createServer();
const io = new SocketServer(httpServer, {
  cors: {
    origin: env.allowedOriginsList,
    credentials: true,
  },
});

const app = createApp(io);
httpServer.on("request", app);

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token as string | undefined;
  if (!token) {
    next(new Error("UNAUTHENTICATED"));
    return;
  }
  try {
    const claims = await verifyAccessToken(token);
    socket.data.user = claims;
    next();
  } catch {
    next(new Error("TOKEN_INVALID"));
  }
});



httpServer.listen(env.PORT, () => {
  console.log(`[ALIBI] Server running on http://localhost:${env.PORT}`);
});

