import http from "node:http";
import { Server as SocketServer } from "socket.io";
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

io.on("connection", (socket) => {
  const userId: string = socket.data.user.sub;
  socket.join(`user:${userId}`);

  socket.on("room:subscribe", (inviteCode: string) => {
    const code = String(inviteCode ?? "").trim().toUpperCase();
    const room = matchCoordinator.getRoomByCode(code);
    if (room && room.members.some((m) => m.userId === userId)) {
      socket.join(`room:${code}`);
      socket.emit("room:state", room);
    }
  });

  socket.on("match:subscribe", (matchId: string) => {
    const match = matchCoordinator.getMatch(String(matchId ?? ""));
    if (match && match.players.some((p) => p.userId === userId)) {
      socket.join(`match:${match.matchId}`);
      socket.emit("match:state", serializeMatchForPlayer(match, userId));
    }
  });
});

httpServer.listen(env.PORT, () => {
  console.log(`[ALIBI] Server running on http://localhost:${env.PORT}`);
});
