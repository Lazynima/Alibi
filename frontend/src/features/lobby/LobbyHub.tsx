import React, { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Copy, Play, ShieldAlert, Users } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { LobbyRoom, StorySummary } from "../../types/game";
import { SessionUser } from "../auth/AuthLanding";

interface Props {
  user: SessionUser;
  accessToken: string;
  room: LobbyRoom | null;
  onRoomUpdated: (room: LobbyRoom) => void;
  onMatchStarted: (matchId: string) => void;
  onSubscribeRoom?: (inviteCode: string) => void;
}

export const LobbyHub: React.FC<Props> = ({
  user,
  accessToken,
  room,
  onRoomUpdated,
  onMatchStarted,
  onSubscribeRoom,
}) => {
  const [stories, setStories] = useState<StorySummary[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState("opera-house");
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ stories: StorySummary[] }>("/api/game/stories")
      .then((res) => setStories(res.stories))
      .catch(() => {});
  }, []);

  async function handleCreateRoom() {
    setError(null);
    try {
      const res = await apiFetch<{ room: LobbyRoom }>("/api/game/rooms", {
        method: "POST",
        token: accessToken,
        body: { storyId: selectedStoryId, avatarSeed: user.avatarSeed },
      });
      onRoomUpdated(res.room);
      onSubscribeRoom?.(res.room.inviteCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room");
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiFetch<{ room: LobbyRoom }>(
        `/api/game/rooms/${joinCode.trim().toUpperCase()}/join`,
        {
          method: "POST",
          token: accessToken,
          body: { avatarSeed: user.avatarSeed },
        }
      );
      onRoomUpdated(res.room);
      onSubscribeRoom?.(res.room.inviteCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid room code");
    }
  }

  async function handleToggleReady() {
    if (!room) return;
    const me = room.members.find((m) => m.userId === user.id);
    const res = await apiFetch<{ room: LobbyRoom }>(`/api/game/rooms/${room.inviteCode}/ready`, {
      method: "POST",
      token: accessToken,
      body: { isReady: !me?.isReady },
    });
    onRoomUpdated(res.room);
  }

  async function handleChangeStory(storyId: string) {
    if (!room) return;
    const res = await apiFetch<{ room: LobbyRoom }>(`/api/game/rooms/${room.inviteCode}/story`, {
      method: "POST",
      token: accessToken,
      body: { storyId },
    });
    onRoomUpdated(res.room);
  }

  async function handleStartMatch() {
    if (!room) return;
    setError(null);
    try {
      const res = await apiFetch<{ state: { matchId: string } }>(
        `/api/game/rooms/${room.inviteCode}/start`,
        {
          method: "POST",
          token: accessToken,
        }
      );
      onMatchStarted(res.state.matchId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot start match yet");
    }
  }

  if (!room) {
    return (
      <div className="grid-2" style={{ marginTop: "1.5rem" }}>
        <div className="dossier-panel dossier-panel--amber" style={{ padding: "1.5rem" }}>
          <span className="badge badge-amber">
            <BookOpen size={13} /> HOST NEW CASEFILE
          </span>
          <h2 className="font-display" style={{ margin: "0.75rem 0 0.4rem" }}>
            Select Mystery Story Pack
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: "1rem" }}>
            Choose a scenario, generate a 6-character invite code, and share it with friends on Discord.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.25rem" }}>
            {stories.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => setSelectedStoryId(story.id)}
                style={{
                  textAlign: "left",
                  padding: "0.9rem",
                  borderRadius: 10,
                  cursor: "pointer",
                  background: selectedStoryId === story.id ? "rgba(245, 158, 11, 0.12)" : "var(--bg-elevated)",
                  border:
                    selectedStoryId === story.id
                      ? "1px solid var(--accent-amber)"
                      : "1px solid var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{story.title}</strong>
                  <span className="badge badge-amber">{story.difficulty}</span>
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: 4 }}>
                  {story.genre} • {story.settingIntro}
                </div>
              </button>
            ))}
          </div>

          <button type="button" className="btn btn-amber" style={{ width: "100%" }} onClick={handleCreateRoom}>
            Create Private Briefing Room
          </button>
        </div>

        <div className="dossier-panel" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <span className="badge badge-emerald">
              <Users size={13} /> JOIN FRIEND&apos;S LOBBY
            </span>
            <h2 className="font-display" style={{ margin: "0.75rem 0 0.4rem" }}>
              Enter Invite Code
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: "1.25rem" }}>
              Got a room code from a friend? Jump straight into their suspect lineup.
            </p>

            <form onSubmit={handleJoinRoom} style={{ display: "flex", gap: "0.65rem" }}>
              <input
                className="input-field font-mono"
                placeholder="e.g. X9K2LP"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                style={{ textTransform: "uppercase", fontSize: "1.15rem", letterSpacing: "0.18em" }}
                required
              />
              <button type="submit" className="btn btn-amber">
                Join
              </button>
            </form>

            {error && (
              <div className="badge badge-crimson" style={{ marginTop: "1rem" }}>
                <ShieldAlert size={13} /> {error}
              </div>
            )}
          </div>

          <div
            style={{
              marginTop: "2rem",
              padding: "1rem",
              borderRadius: 10,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid var(--border-subtle)",
              fontSize: "0.85rem",
              color: "var(--text-secondary)",
              lineHeight: 1.55,
            }}
          >
            <strong style={{ color: "var(--text-primary)" }}>How ALIBI Works:</strong>
            <br />
            1. Everyone gets a suspect role, a 3-slot alibi timeline, and a secret (1 player is the Culprit; innocents have petty secrets).
            <br />
            2. You only get <strong>2 Investigation Points</strong> to search the 5-room map—share clues and slam <strong>CONTRADICTION!</strong> when someone&apos;s timeline breaks.
          </div>
        </div>
      </div>
    );
  }

  const isHost = room.hostUserId === user.id;
  const currentStory = stories.find((s) => s.id === room.storyId);

  return (
    <div className="dossier-panel dossier-panel--amber" style={{ padding: "1.6rem", marginTop: "1.5rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "1rem", alignItems: "center" }}>
        <div>
          <span className="badge badge-amber">BRIEFING LOBBY</span>
          <h2 className="font-display" style={{ margin: "0.4rem 0 0.2rem" }}>
            {currentStory?.title ?? room.storyId}
          </h2>
          <span style={{ color: "var(--text-secondary)", fontSize: "0.88rem" }}>
            {currentStory?.settingIntro}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div
            className="font-mono"
            style={{
              padding: "0.55rem 1rem",
              borderRadius: 10,
              background: "#0b0d12",
              border: "1px dashed var(--accent-amber)",
              fontSize: "1.2rem",
              letterSpacing: "0.2em",
              color: "#fbbf24",
            }}
          >
            {room.inviteCode}
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              navigator.clipboard.writeText(room.inviteCode);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
          >
            <Copy size={15} /> {copied ? "Copied!" : "Copy Code"}
          </button>
        </div>
      </div>

      {isHost && stories.length > 0 && (
        <div style={{ marginTop: "1.25rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {stories.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`btn ${room.storyId === s.id ? "btn-amber" : "btn-ghost"}`}
              onClick={() => handleChangeStory(s.id)}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}

      <div style={{ marginTop: "1.5rem" }}>
        <h3 style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
          SUSPECTS IN ROOM ({room.members.length} / {currentStory?.maxPlayers ?? 6})
        </h3>
        <div className="grid-2">
          {room.members.map((member) => (
            <div
              key={member.userId}
              style={{
                padding: "0.85rem 1rem",
                borderRadius: 10,
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <strong>{member.displayName}</strong>
                {member.userId === room.hostUserId && (
                  <span className="badge badge-amber" style={{ marginLeft: 8 }}>
                    HOST
                  </span>
                )}
              </div>
              <span className={`badge ${member.isReady ? "badge-emerald" : "badge-crimson"}`}>
                <CheckCircle2 size={12} /> {member.isReady ? "READY" : "WAITING"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="badge badge-crimson" style={{ marginTop: "1rem" }}>
          {error}
        </div>
      )}

      <div style={{ marginTop: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button type="button" className="btn btn-ghost" onClick={handleToggleReady}>
          Toggle Ready Status
        </button>

        {isHost && (
          <button
            type="button"
            className="btn btn-amber"
            disabled={room.members.length < 2}
            onClick={handleStartMatch}
          >
            <Play size={16} /> Deal Dossiers &amp; Begin Case
          </button>
        )}
      </div>
    </div>
  );
};
