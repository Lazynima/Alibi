export type MatchPhase =
  | "BRIEFING"
  | "INVESTIGATION"
  | "INTERROGATION"
  | "TWIST"
  | "ACCUSATION"
  | "REVEAL";

export interface StorySummary {
  id: string;
  title: string;
  genre: string;
  difficulty: "Classic" | "Tricky" | "Mastermind";
  settingIntro: string;
  minPlayers: number;
  maxPlayers: number;
}

export interface RoomMember {
  userId: string;
  displayName: string;
  avatarSeed: string;
  isReady: boolean;
}

export interface LobbyRoom {
  roomId: string;
  inviteCode: string;
  hostUserId: string;
  storyId: string;
  status: "LOBBY" | "IN_PROGRESS" | "COMPLETED";
  members: RoomMember[];
  activeMatchId: string | null;
}

export interface StoryRoomNode {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  description: string;
}

export interface ClueCard {
  id: string;
  roomId: string;
  title: string;
  summary: string;
  forensicTag: string;
  timestampHint: string;
  isShared: boolean;
  isFoundByMe: boolean;
  wasTampered?: boolean;
}

export interface MatchPlayerView {
  userId: string;
  displayName: string;
  avatarSeed: string;
  character: {
    id: string;
    name: string;
    roleTitle: string;
    color: string;
    alibiTimeline: {
      "9:15": string;
      "9:30": string;
      "9:45": string;
    };
    witnessSnippet?: string;
    secretNote?: string;
  };
  investigationPoints?: number;
  sharedClueCount: number;
  hasSubmittedAccusation: boolean;
  isCulprit?: boolean;
  score?: number;
  accusation?: {
    accusedUserId: string | null;
    accusedMethodId: string | null;
    accusedClueId: string | null;
  };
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

export interface LinkAttemptResult {
  id: string;
  userId: string;
  nodeAId: string;
  nodeBId: string;
  isMatch: boolean;
  outcomeType: "CONTRADICTION" | "CORROBORATION" | "MISMATCH";
  insight: string;
  suggestedTargetUserId?: string;
  suggestedTimeSlot?: "9:15" | "9:30" | "9:45";
  suggestedClueId?: string;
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

export interface MatchViewState {
  matchId: string;
  roomId: string;
  phase: MatchPhase;
  phaseEndsAt: string;
  story: {
    id: string;
    title: string;
    genre: string;
    difficulty: string;
    settingIntro: string;
    incidentReport: string;
    timeSlots: ["9:15", "9:30", "9:45"];
    rooms: StoryRoomNode[];
    methods: Array<{ id: string; label: string; description: string }>;
    midpointTwist: {
      headline: string;
      detail: string;
      crucialTimeSlot: "9:15" | "9:30" | "9:45";
    } | null;
  };
  me: {
    userId: string;
    characterId: string;
    isCulprit: boolean;
    investigationPoints: number;
    searchedRoomIds?: string[],
    linkTriesRemaining: number;
    unlockedInsights: string[];
    canTamperClue: boolean;
    tamperedClueId: string | null;
    myAccusation: {
      accusedUserId: string | null;
      accusedMethodId: string | null;
      accusedClueId: string | null;
    };
  };
  players: MatchPlayerView[];
  clues: ClueCard[];
  contradictions: ContradictionEvent[];
  latestContradiction?: ContradictionEvent | null;
  latestLinkResult?: LinkAttemptResult | null;
  messages: ChatMessage[];
  reveal: {
    culpritUserId: string;
    culpritCharacterId: string;
    methodId: string;
    smokingGunClueId: string;
    explanation: string;
  } | null;
}


