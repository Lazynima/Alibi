import crypto from "node:crypto";
import { getStoryPack } from "../../data/stories.js";
import {
  AuthoritativeMatchState,
  computeMatchScores,
  MatchPhase,
  PlayerSlotState,
} from "./game.engine.js";

export interface LobbyRoomState {
  roomId: string;
  inviteCode: string;
  hostUserId: string;
  storyId: string;
  status: "LOBBY" | "IN_PROGRESS" | "COMPLETED";
  members: Array<{
    userId: string;
    displayName: string;
    avatarSeed: string;
    isReady: boolean;
  }>;
  activeMatchId: string | null;
}

const PHASE_DURATIONS_MS: Record<MatchPhase, number> = {
  BRIEFING: 45_000,
  INVESTIGATION: 120_000,
  INTERROGATION: 180_000,
  TWIST: 45_000,
  ACCUSATION: 60_000,
  REVEAL: 0,
};

const PHASE_ORDER: MatchPhase[] = [
  "BRIEFING",
  "INVESTIGATION",
  "INTERROGATION",
  "TWIST",
  "ACCUSATION",
  "REVEAL",
];

class MatchCoordinator {
  private roomsByCode = new Map<string, LobbyRoomState>();
  private matchesById = new Map<string, AuthoritativeMatchState>();
  private locks = new Map<string, Promise<void>>();

  private async withLock<T>(key: string, fn: () => Promise<T> | T): Promise<T> {
    const prev = this.locks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.locks.set(key, prev.then(() => next));
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  private generateInviteCode(): string {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    return this.roomsByCode.has(code) ? this.generateInviteCode() : code;
  }

  createRoom(
    host: { userId: string; displayName: string; avatarSeed: string },
    storyId = "opera-house"
  ): LobbyRoomState {
    const inviteCode = this.generateInviteCode();
    const room: LobbyRoomState = {
      roomId: crypto.randomUUID(),
      inviteCode,
      hostUserId: host.userId,
      storyId: getStoryPack(storyId).id,
      status: "LOBBY",
      members: [
        {
          userId: host.userId,
          displayName: host.displayName,
          avatarSeed: host.avatarSeed,
          isReady: true,
        },
      ],
      activeMatchId: null,
    };
    this.roomsByCode.set(inviteCode, room);
    return room;
  }

  getRoomByCode(inviteCode: string): LobbyRoomState | undefined {
    return this.roomsByCode.get(inviteCode.trim().toUpperCase());
  }

  async joinRoom(
    inviteCode: string,
    player: { userId: string; displayName: string; avatarSeed: string }
  ): Promise<LobbyRoomState> {
    const code = inviteCode.trim().toUpperCase();
    return this.withLock(`room:${code}`, () => {
      const room = this.roomsByCode.get(code);
      if (!room) throw new Error("ROOM_NOT_FOUND");

      const existing = room.members.find((m) => m.userId === player.userId);
      if (existing) return room;

      if (room.status !== "LOBBY") throw new Error("MATCH_ALREADY_STARTED");

      const story = getStoryPack(room.storyId);
      if (room.members.length >= story.characters.length) {
        throw new Error("ROOM_FULL");
      }

      room.members.push({
        userId: player.userId,
        displayName: player.displayName,
        avatarSeed: player.avatarSeed,
        isReady: false,
      });
      return room;
    });
  }

  async setPlayerReady(inviteCode: string, userId: string, isReady: boolean): Promise<LobbyRoomState> {
    const code = inviteCode.trim().toUpperCase();
    return this.withLock(`room:${code}`, () => {
      const room = this.roomsByCode.get(code);
      if (!room) throw new Error("ROOM_NOT_FOUND");
      const member = room.members.find((m) => m.userId === userId);
      if (!member) throw new Error("NOT_A_MEMBER");
      member.isReady = isReady;
      return room;
    });
  }

  async selectStory(inviteCode: string, hostUserId: string, storyId: string): Promise<LobbyRoomState> {
    const code = inviteCode.trim().toUpperCase();
    return this.withLock(`room:${code}`, () => {
      const room = this.roomsByCode.get(code);
      if (!room) throw new Error("ROOM_NOT_FOUND");
      if (room.hostUserId !== hostUserId) throw new Error("ONLY_HOST_CAN_CHANGE_STORY");
      room.storyId = getStoryPack(storyId).id;
      return room;
    });
  }

  async startMatch(
    inviteCode: string,
    hostUserId: string,
    forcedCulpritIndex?: number
  ): Promise<AuthoritativeMatchState> {
    const code = inviteCode.trim().toUpperCase();
    return this.withLock(`room:${code}`, () => {
      const room = this.roomsByCode.get(code);
      if (!room) throw new Error("ROOM_NOT_FOUND");
      if (room.hostUserId !== hostUserId) throw new Error("ONLY_HOST_CAN_START");
      if (room.members.length < 2) throw new Error("NEED_AT_LEAST_2_PLAYERS");

      const story = getStoryPack(room.storyId);
      const shuffledChars = [...story.characters].sort(() => crypto.randomInt(-1, 2));
      const culpritIndex =
        typeof forcedCulpritIndex === "number"
          ? forcedCulpritIndex % room.members.length
          : crypto.randomInt(0, room.members.length);

      const players: PlayerSlotState[] = room.members.map((member, idx) => ({
        userId: member.userId,
        displayName: member.displayName,
        avatarSeed: member.avatarSeed,
        characterId: shuffledChars[idx]!.id,
        isCulprit: idx === culpritIndex,
        investigationPoints: 2,
        linkTriesRemaining: 2,
        foundClueIds: [],
        sharedClueIds: [],
        unlockedInsights: [],
        accusedUserId: null,
        accusedMethodId: null,
        accusedClueId: null,
        score: 0,
      }));

      const matchId = crypto.randomUUID();
      const match: AuthoritativeMatchState = {
        matchId,
        roomId: room.roomId,
        storyId: story.id,
        phase: "BRIEFING",
        phaseEndsAt: new Date(Date.now() + PHASE_DURATIONS_MS.BRIEFING).toISOString(),
        culpritUserId: players[culpritIndex]!.userId,
        tamperedClueId: null,
        twistRevealed: false,
        players,
        contradictions: [],
        latestLinkResult: null,
        messages: [],
      };

      room.status = "IN_PROGRESS";
      room.activeMatchId = matchId;
      this.matchesById.set(matchId, match);
      return match;
    });
  }

  getMatch(matchId: string): AuthoritativeMatchState | undefined {
    return this.matchesById.get(matchId);
  }

  async investigateRoom(
    matchId: string,
    userId: string,
    roomId: string
  ): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");
      if (match.phase !== "INVESTIGATION" && match.phase !== "BRIEFING") {
        throw new Error("INVESTIGATION_CLOSED");
      }

      const player = match.players.find((p) => p.userId === userId);
      if (!player) throw new Error("NOT_A_PARTICIPANT");
      if (player.investigationPoints <= 0) {
        throw new Error("NO_INVESTIGATION_POINTS_LEFT");
      }

      const story = getStoryPack(match.storyId);
      const roomExists = story.rooms.some((r) => r.id === roomId);
      if (!roomExists) throw new Error("INVALID_ROOM_ID");

      const activeCharacterIds = new Set(match.players.map((p) => p.characterId));
      const roomClues = story.clues.filter(
        (c) => c.roomId === roomId && activeCharacterIds.has(c.implicatesCharacterId)
      );
      const fallbackClues = story.clues.filter((c) => c.roomId === roomId);
      const pool = roomClues.length > 0 ? roomClues : fallbackClues;

      const unfoundInRoom = pool.find((c) => !player.foundClueIds.includes(c.id));
      const unfoundInStory = story.clues.find((c) => !player.foundClueIds.includes(c.id));
      const unfound = unfoundInRoom ?? unfoundInStory ?? pool[0];
      player.investigationPoints -= 1;

      if (unfound && !player.foundClueIds.includes(unfound.id)) {
        player.foundClueIds.push(unfound.id);
      }

      return match;
    });
  }

  async linkEvidence(
    matchId: string,
    userId: string,
    clueAId: string,
    clueBId: string
  ): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");
      const player = match.players.find((p) => p.userId === userId);
      if (!player) throw new Error("NOT_A_PARTICIPANT");
      if (player.linkTriesRemaining <= 0) {
        throw new Error("NO_LINK_TRIES_LEFT");
      }
      if (!clueAId || !clueBId || clueAId === clueBId) {
        throw new Error("SELECT_TWO_DISTINCT_CLUES");
      }

      const story = getStoryPack(match.storyId);
      const clueA = story.clues.find((c) => c.id === clueAId);
      const clueB = story.clues.find((c) => c.id === clueBId);
      if (!clueA || !clueB) throw new Error("INVALID_CLUE_ID");

      const allShared = new Set(match.players.flatMap((p) => p.sharedClueIds));
      const hasA = player.foundClueIds.includes(clueA.id) || allShared.has(clueA.id);
      const hasB = player.foundClueIds.includes(clueB.id) || allShared.has(clueB.id);
      if (!hasA || !hasB) throw new Error("CLUE_NOT_ACCESSIBLE");

      player.linkTriesRemaining -= 1;

      const sameSuspect = clueA.implicatesCharacterId === clueB.implicatesCharacterId;
      const bothCriticalTime =
        clueA.timestampHint === story.midpointTwist.crucialTimeSlot &&
        clueB.timestampHint === story.midpointTwist.crucialTimeSlot;

      const isMatch = sameSuspect || bothCriticalTime;
      const implicatedChar = story.characters.find((c) => c.id === clueA.implicatesCharacterId);

      const insightText = isMatch
        ? sameSuspect
          ? `LINK VERIFIED (${clueA.title} + ${clueB.title}): Both point to ${implicatedChar?.name ?? "the same suspect"} around ${clueA.timestampHint}—check their claimed alibi for that slot!`
          : `LINK VERIFIED (${clueA.title} + ${clueB.title}): Both anchor to the ${story.midpointTwist.crucialTimeSlot} window (${story.midpointTwist.headline}). Compare every suspect's ${story.midpointTwist.crucialTimeSlot} alibi against it.`
        : `MISMATCHED LINK: ${clueA.title} and ${clueB.title} do not corroborate each other. Try pairing clues that share a suspect or timeline anchor.`;

      if (isMatch && !player.unlockedInsights.includes(insightText)) {
        player.unlockedInsights.push(insightText);
      }

      match.latestLinkResult = {
        id: crypto.randomUUID(),
        userId,
        clueAId,
        clueBId,
        isMatch,
        insight: insightText,
        createdAt: new Date().toISOString(),
      };

      return match;
    });
  }

  async shareClue(matchId: string, userId: string, clueId: string): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");
      const player = match.players.find((p) => p.userId === userId);
      if (!player) throw new Error("NOT_A_PARTICIPANT");
      if (!player.foundClueIds.includes(clueId)) {
        throw new Error("CLUE_NOT_IN_POSSESSION");
      }
      if (!player.sharedClueIds.includes(clueId)) {
        player.sharedClueIds.push(clueId);
      }
      return match;
    });
  }

  async tamperClue(matchId: string, userId: string, clueId: string): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");
      const player = match.players.find((p) => p.userId === userId);
      if (!player || !player.isCulprit) {
        throw new Error("ONLY_CULPRIT_CAN_TAMPER");
      }
      if (match.tamperedClueId !== null) {
        throw new Error("TAMPER_ALREADY_USED");
      }
      const story = getStoryPack(match.storyId);
      if (!story.clues.some((c) => c.id === clueId)) {
        throw new Error("INVALID_CLUE_ID");
      }
      match.tamperedClueId = clueId;
      return match;
    });
  }

  async slamContradiction(
    matchId: string,
    challengerUserId: string,
    targetUserId: string,
    timeSlot: "9:15" | "9:30" | "9:45",
    clueId: string,
    statementNote: string
  ): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");
      const challenger = match.players.find((p) => p.userId === challengerUserId);
      const target = match.players.find((p) => p.userId === targetUserId);
      if (!challenger || !target) throw new Error("INVALID_PARTICIPANT");

      const allShared = new Set(match.players.flatMap((p) => p.sharedClueIds));
      if (!challenger.foundClueIds.includes(clueId) && !allShared.has(clueId)) {
        throw new Error("CLUE_NOT_ACCESSIBLE");
      }

      if (!challenger.sharedClueIds.includes(clueId) && challenger.foundClueIds.includes(clueId)) {
        challenger.sharedClueIds.push(clueId);
      }

      const story = getStoryPack(match.storyId);
      const clue = story.clues.find((c) => c.id === clueId)!;
      const targetChar = story.characters.find((c) => c.id === target.characterId)!;

      match.contradictions.push({
        id: crypto.randomUUID(),
        challengerUserId,
        challengerName: challenger.displayName,
        targetUserId,
        targetCharacterName: targetChar.name,
        timeSlot,
        clueId,
        clueTitle: clue.title,
        statementNote: statementNote.trim().slice(0, 140),
        createdAt: new Date().toISOString(),
      });

      return match;
    });
  }

  async postMessage(matchId: string, userId: string, body: string): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");
      const player = match.players.find((p) => p.userId === userId);
      if (!player) throw new Error("NOT_A_PARTICIPANT");

      const story = getStoryPack(match.storyId);
      const char = story.characters.find((c) => c.id === player.characterId)!;

      match.messages.push({
        id: crypto.randomUUID(),
        userId: player.userId,
        displayName: player.displayName,
        characterName: char.name,
        characterColor: char.color,
        body: body.trim().slice(0, 300),
        sentAt: new Date().toISOString(),
      });
      if (match.messages.length > 100) {
        match.messages.shift();
      }
      return match;
    });
  }

  async advancePhase(matchId: string): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");

      const idx = PHASE_ORDER.indexOf(match.phase);
      if (idx === -1 || idx >= PHASE_ORDER.length - 1) {
        return match;
      }

      const nextPhase = PHASE_ORDER[idx + 1]!;
      match.phase = nextPhase;
      match.phaseEndsAt = new Date(Date.now() + PHASE_DURATIONS_MS[nextPhase]).toISOString();

      if (nextPhase === "TWIST") {
        match.twistRevealed = true;
      }
      if (nextPhase === "REVEAL") {
        const scored = computeMatchScores(match);
        this.matchesById.set(matchId, scored);
        return scored;
      }

      return match;
    });
  }

  async submitAccusation(
    matchId: string,
    userId: string,
    payload: { accusedUserId: string; accusedMethodId: string; accusedClueId: string }
  ): Promise<AuthoritativeMatchState> {
    return this.withLock(`match:${matchId}`, () => {
      const match = this.matchesById.get(matchId);
      if (!match) throw new Error("MATCH_NOT_FOUND");
      const player = match.players.find((p) => p.userId === userId);
      if (!player) throw new Error("NOT_A_PARTICIPANT");

      player.accusedUserId = payload.accusedUserId;
      player.accusedMethodId = payload.accusedMethodId;
      player.accusedClueId = payload.accusedClueId;

      const everyoneSubmitted = match.players.every(
        (p) => p.accusedUserId && p.accusedMethodId && p.accusedClueId
      );
      if (everyoneSubmitted) {
        const scored = computeMatchScores(match);
        this.matchesById.set(matchId, scored);
        return scored;
      }

      return match;
    });
  }
}

export const matchCoordinator = new MatchCoordinator();

