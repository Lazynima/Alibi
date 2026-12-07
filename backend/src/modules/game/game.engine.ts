import { getStoryPack, StoryClue, StoryPack } from "../../data/stories.js";

export type MatchPhase =
  | "BRIEFING"
  | "INVESTIGATION"
  | "INTERROGATION"
  | "TWIST"
  | "ACCUSATION"
  | "REVEAL";

export interface PlayerSlotState {
  userId: string;
  displayName: string;
  avatarSeed: string;
  characterId: string;
  isCulprit: boolean;
  investigationPoints: number;
  foundClueIds: string[];
  sharedClueIds: string[];
  accusedUserId: string | null;
  accusedMethodId: string | null;
  accusedClueId: string | null;
  score: number;
}

export interface ContradictionEvent {
  id: string;
  challengerUserId: string;
  challengerName: string;
  targetUserId: string;
  targetCharacterName: string;
  timeSlot: "9:15" | "9:30" | "9:45";
  clueId: string;
  clueTitle: string;
  statementNote: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  displayName: string;
  characterName: string;
  characterColor: string;
  body: string;
  sentAt: string;
}

export interface AuthoritativeMatchState {
  matchId: string;
  roomId: string;
  storyId: string;
  phase: MatchPhase;
  phaseEndsAt: string;
  culpritUserId: string;
  tamperedClueId: string | null;
  twistRevealed: boolean;
  players: PlayerSlotState[];
  contradictions: ContradictionEvent[];
  messages: ChatMessage[];
}

/**
 * ASYMMETRIC SERIALIZER (Zero-Leak Security Boundary)
 * Builds a tailored view for `viewerUserId`.
 * - Never reveals `isCulprit` or `culpritUserId` before `REVEAL`.
 * - Never reveals unsearched room clues to a player who hasn't found them (unless shared on the board).
 * - Never reveals other players' private petty secrets before `REVEAL`.
 */
export function serializeMatchForPlayer(state: AuthoritativeMatchState, viewerUserId: string) {
  const story: StoryPack = getStoryPack(state.storyId);
  const viewer = state.players.find((p) => p.userId === viewerUserId);
  if (!viewer) {
    throw new Error("FORBIDDEN_NOT_PARTICIPANT");
  }

  const isReveal = state.phase === "REVEAL";
  const allSharedClueIds = new Set<string>(state.players.flatMap((p) => p.sharedClueIds));
  const viewerAccessibleClueIds = new Set<string>([...viewer.foundClueIds, ...allSharedClueIds]);

  const formatClue = (clue: StoryClue) => {
    const isTampered = state.tamperedClueId === clue.id && !isReveal;
    return {
      id: clue.id,
      roomId: clue.roomId,
      title: clue.title,
      summary: isTampered ? clue.tamperedSummary : clue.summary,
      forensicTag: clue.forensicTag,
      timestampHint: clue.timestampHint,
      isShared: allSharedClueIds.has(clue.id),
      isFoundByMe: viewer.foundClueIds.includes(clue.id),
      // Only expose tamper flag to the Culprit or during final Reveal
      wasTampered: (viewer.isCulprit || isReveal) ? state.tamperedClueId === clue.id : undefined,
    };
  };

  const accessibleClues = story.clues
    .filter((c) => viewerAccessibleClueIds.has(c.id) || isReveal)
    .map(formatClue);

  const playersView = state.players.map((p) => {
    const char = story.characters.find((c) => c.id === p.characterId)!;
    const isSelf = p.userId === viewerUserId;
    return {
      userId: p.userId,
      displayName: p.displayName,
      avatarSeed: p.avatarSeed,
      character: {
        id: char.id,
        name: char.name,
        roleTitle: char.roleTitle,
        color: char.color,
        alibiTimeline: char.alibiTimeline,
        // Private witness snippet & secret only visible to self (or at Reveal)
        witnessSnippet: isSelf || isReveal ? char.witnessSnippet : undefined,
        secretNote:
          isSelf || isReveal
            ? p.isCulprit
              ? char.culpritMotiveSecret
              : char.innocentPettySecret
            : undefined,
      },
      investigationPoints: isSelf ? p.investigationPoints : undefined,
      sharedClueCount: p.sharedClueIds.length,
      hasSubmittedAccusation: Boolean(p.accusedUserId && p.accusedMethodId && p.accusedClueId),
      // Strictly hidden until REVEAL (except self knows their own role)
      isCulprit: isSelf || isReveal ? p.isCulprit : undefined,
      score: isReveal ? p.score : undefined,
      accusation: isReveal
        ? {
            accusedUserId: p.accusedUserId,
            accusedMethodId: p.accusedMethodId,
            accusedClueId: p.accusedClueId,
          }
        : undefined,
    };
  });

  const culpritPlayer = state.players.find((p) => p.isCulprit)!;
  const canonicalSolution = isReveal
    ? {
        culpritUserId: culpritPlayer.userId,
        culpritCharacterId: culpritPlayer.characterId,
        ...story.culpritSolutions[culpritPlayer.characterId],
      }
    : null;

  return {
    matchId: state.matchId,
    roomId: state.roomId,
    phase: state.phase,
    phaseEndsAt: state.phaseEndsAt,
    story: {
      id: story.id,
      title: story.title,
      genre: story.genre,
      difficulty: story.difficulty,
      settingIntro: story.settingIntro,
      incidentReport: story.incidentReport,
      timeSlots: story.timeSlots,
      rooms: story.rooms,
      methods: story.methods,
      midpointTwist: state.twistRevealed || isReveal ? story.midpointTwist : null,
    },
    me: {
      userId: viewer.userId,
      characterId: viewer.characterId,
      isCulprit: viewer.isCulprit,
      investigationPoints: viewer.investigationPoints,
      canTamperClue: viewer.isCulprit && state.tamperedClueId === null,
      tamperedClueId: viewer.isCulprit ? state.tamperedClueId : null,
      myAccusation: {
        accusedUserId: viewer.accusedUserId,
        accusedMethodId: viewer.accusedMethodId,
        accusedClueId: viewer.accusedClueId,
      },
    },
    players: playersView,
    clues: accessibleClues,
    contradictions: state.contradictions,
    messages: state.messages,
    reveal: canonicalSolution,
  };
}

/**
 * Deterministic scoring engine executed atomically when a match enters REVEAL.
 */
export function computeMatchScores(state: AuthoritativeMatchState): AuthoritativeMatchState {
  const story = getStoryPack(state.storyId);
  const culprit = state.players.find((p) => p.isCulprit);
  if (!culprit) return state;

  const solution = story.culpritSolutions[culprit.characterId];
  let fooledDetectives = 0;
  const totalDetectives = state.players.filter((p) => !p.isCulprit).length;

  const updatedPlayers = state.players.map((player) => {
    if (player.isCulprit) {
      return player; // Computed after counting fooled detectives
    }

    let score = 0;
    const caughtWho = player.accusedUserId === culprit.userId;
    const caughtHow = solution && player.accusedMethodId === solution.methodId;
    const caughtClue = solution && player.accusedClueId === solution.smokingGunClueId;

    if (caughtWho) score += 50;
    else fooledDetectives += 1;

    if (caughtHow) score += 25;
    if (caughtClue) score += 25;

    return {
      ...player,
      score,
    };
  });

  // Culprit score scales with how many detectives failed to identify them
  const culpritScore =
    totalDetectives > 0
      ? Math.round((fooledDetectives / totalDetectives) * 80) + (state.tamperedClueId ? 20 : 0)
      : 100;

  return {
    ...state,
    phase: "REVEAL",
    players: updatedPlayers.map((p) =>
      p.isCulprit ? { ...p, score: Math.min(100, culpritScore) } : p
    ),
  };
}
