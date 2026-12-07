import { Router } from "express";
import { Server as SocketServer } from "socket.io";
import { z } from "zod";
import { listStorySummaries } from "../../data/stories.js";
import { AuthenticatedRequest, requireAuth } from "../../middleware/auth.middleware.js";
import { serializeMatchForPlayer } from "./game.engine.js";
import { matchCoordinator } from "./match.store.js";

const CreateRoomSchema = z.object({
  storyId: z.string().min(1).default("opera-house"),
  avatarSeed: z.string().default("detective-1"),
});

const InvestigateSchema = z.object({
  roomId: z.string().min(1),
});

const ClueActionSchema = z.object({
  clueId: z.string().min(1),
});

const LinkCluesSchema = z.object({
  clueAId: z.string().min(1),
  clueBId: z.string().min(1),
});

const ContradictionSchema = z.object({
  targetUserId: z.string().uuid(),
  timeSlot: z.enum(["9:15", "9:30", "9:45"]),
  clueId: z.string().min(1),
  statementNote: z.string().min(2).max(140),
});

const ChatSchema = z.object({
  body: z.string().min(1).max(300),
});

const AccusationSchema = z.object({
  accusedUserId: z.string().uuid(),
  accusedMethodId: z.string().min(1),
  accusedClueId: z.string().min(1),
});

function broadcastMatchUpdate(io: SocketServer | undefined, matchId: string) {
  if (!io) return;
  const match = matchCoordinator.getMatch(matchId);
  if (!match) return;
  for (const player of match.players) {
    io.to(`user:${player.userId}`).emit("match:state", serializeMatchForPlayer(match, player.userId));
  }
}

export function createGameRouter(io?: SocketServer): Router {
  const router = Router();

  router.get("/stories", (_req, res) => {
    res.json({ stories: listStorySummaries() });
  });

  router.post("/rooms", requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = CreateRoomSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }

    const room = matchCoordinator.createRoom(
      {
        userId: req.user!.sub,
        displayName: req.user!.displayName,
        avatarSeed: parsed.data.avatarSeed,
      },
      parsed.data.storyId
    );
    res.status(201).json({ room });
  });

  router.get("/rooms/:inviteCode", requireAuth, (req, res) => {
    const room = matchCoordinator.getRoomByCode(String(req.params.inviteCode));
    if (!room) {
      res.status(404).json({ error: { code: "ROOM_NOT_FOUND" } });
      return;
    }
    res.json({ room });
  });

  router.post("/rooms/:inviteCode/join", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const room = await matchCoordinator.joinRoom(String(req.params.inviteCode), {
        userId: req.user!.sub,
        displayName: req.user!.displayName,
        avatarSeed: String(req.body?.avatarSeed ?? "detective-2"),
      });
      io?.to(`room:${room.inviteCode}`).emit("room:state", room);
      res.json({ room });
    } catch (err) {
      const message = err instanceof Error ? err.message : "JOIN_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/rooms/:inviteCode/ready", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const room = await matchCoordinator.setPlayerReady(
        String(req.params.inviteCode),
        req.user!.sub,
        Boolean(req.body?.isReady)
      );
      io?.to(`room:${room.inviteCode}`).emit("room:state", room);
      res.json({ room });
    } catch (err) {
      const message = err instanceof Error ? err.message : "READY_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/rooms/:inviteCode/story", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const room = await matchCoordinator.selectStory(
        String(req.params.inviteCode),
        req.user!.sub,
        String(req.body?.storyId ?? "opera-house")
      );
      io?.to(`room:${room.inviteCode}`).emit("room:state", room);
      res.json({ room });
    } catch (err) {
      const message = err instanceof Error ? err.message : "STORY_SELECT_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/rooms/:inviteCode/start", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const match = await matchCoordinator.startMatch(String(req.params.inviteCode), req.user!.sub);
      const room = matchCoordinator.getRoomByCode(String(req.params.inviteCode));
      if (room) {
        io?.to(`room:${room.inviteCode}`).emit("room:started", { matchId: match.matchId });
      }
      broadcastMatchUpdate(io, match.matchId);
      res.status(201).json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "START_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.get("/matches/:matchId", requireAuth, (req: AuthenticatedRequest, res) => {
    const match = matchCoordinator.getMatch(String(req.params.matchId));
    if (!match) {
      res.status(404).json({ error: { code: "MATCH_NOT_FOUND" } });
      return;
    }
    try {
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch {
      res.status(403).json({ error: { code: "FORBIDDEN_NOT_PARTICIPANT" } });
    }
  });

  router.post("/matches/:matchId/investigate", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = InvestigateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }
    try {
      const match = await matchCoordinator.investigateRoom(
        String(req.params.matchId),
        req.user!.sub,
        parsed.data.roomId
      );
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "INVESTIGATE_FAILED";
      res.status(409).json({ error: { code: message } });
    }
  });

    router.post("/matches/:matchId/link", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = LinkCluesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }
    try {
      const match = await matchCoordinator.linkEvidence(
        String(req.params.matchId),
        req.user!.sub,
        parsed.data.clueAId,
        parsed.data.clueBId
      );
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "LINK_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/matches/:matchId/share-clue", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = ClueActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }
    try {
      const match = await matchCoordinator.shareClue(
        String(req.params.matchId),
        req.user!.sub,
        parsed.data.clueId
      );
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "SHARE_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/matches/:matchId/tamper", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = ClueActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }
    try {
      const match = await matchCoordinator.tamperClue(
        String(req.params.matchId),
        req.user!.sub,
        parsed.data.clueId
      );
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "TAMPER_FAILED";
      res.status(403).json({ error: { code: message } });
    }
  });

  router.post("/matches/:matchId/contradict", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = ContradictionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }
    try {
      const match = await matchCoordinator.slamContradiction(
        String(req.params.matchId),
        req.user!.sub,
        parsed.data.targetUserId,
        parsed.data.timeSlot,
        parsed.data.clueId,
        parsed.data.statementNote
      );
      const latestContradiction = match.contradictions[match.contradictions.length - 1];
      for (const p of match.players) {
        io?.to(`user:${p.userId}`).emit("match:contradiction", latestContradiction);
      }
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "CONTRADICTION_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/matches/:matchId/chat", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = ChatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }
    try {
      const match = await matchCoordinator.postMessage(
        String(req.params.matchId),
        req.user!.sub,
        parsed.data.body
      );
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "CHAT_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/matches/:matchId/advance", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const match = await matchCoordinator.advancePhase(String(req.params.matchId));
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "ADVANCE_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  router.post("/matches/:matchId/accuse", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = AccusationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }
    try {
      const match = await matchCoordinator.submitAccusation(
        String(req.params.matchId),
        req.user!.sub,
        parsed.data
      );
      broadcastMatchUpdate(io, match.matchId);
      res.json({ state: serializeMatchForPlayer(match, req.user!.sub) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "ACCUSE_FAILED";
      res.status(400).json({ error: { code: message } });
    }
  });

  return router;
}

