import React, { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Clock, Copy, Play, ShieldAlert, Users } from "lucide-react";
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ stories: StorySummary[] }>("/api/game/stories")
      .then((res) => setStories(res.stories))
      .catch(() => {});
  }, []);

  // Keep lobby members & ready statuses synced even if a socket broadcast is missed
  useEffect(() => {
    if (!room?.inviteCode || !accessToken) return;
    const code = room.inviteCode.toUpperCase();
    onSubscribeRoom?.(code);

    const timer = window.setInterval(() => {
      apiFetch<{ room: LobbyRoom }>(`/api/game/rooms/${code}`, {
        token: accessToken,
      })
        .then((res) => {
          onRoomUpdated(res.room);
          if (res.room.activeMatchId) {
            onMatchStarted(res.room.activeMatchId);
          }
        })
        .catch(() => {});
    }, 2000);

    return () => clearInterval(timer);
  }, [room?.inviteCode, accessToken]);

  async function handleCreateRoom() {
    setError(null);
    setBusy(true);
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
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const code = joinCode.trim().toUpperCase();
      const res = await apiFetch<{ room: LobbyRoom }>(`/api/game/rooms/${code}/join`, {
        method: "POST",
        token: accessToken,
        body: { avatarSeed: user.avatarSeed },
      });
      onRoomUpdated(res.room);
      onSubscribeRoom?.(res.room.inviteCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid room code");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleReady() {
    if (!room || busy) return;
    setError(null);
    setBusy(true);
    try {
      const me = room.members.find((m) => m.userId === user.id);
      const res = await apiFetch<{ room: LobbyRoom }>(
        `/api/game/rooms/${room.inviteCode.toUpperCase()}/ready`,
        {
          method: "POST",
          token: accessToken,
          body: { isReady: !me?.isReady },
        }
      );
      onRoomUpdated(res.room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update ready status");
    } finally {
      setBusy(false);
    }
  }

  async function handleChangeStory(storyId: string) {
    if (!room || busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ room: LobbyRoom }>(
        `/api/game/rooms/${room.inviteCode.toUpperCase()}/story`,
        {
          method: "POST",
          token: accessToken,
          body: { storyId },
        }
      );
      onRoomUpdated(res.room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change story");
    } finally {
      setBusy(false);
    }
  }

  async function handleStartMatch() {
    if (!room || busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ state: { matchId: string } }>(
        `/api/game/rooms/${room.inviteCode.toUpperCase()}/start`,
        {
          method: "POST",
          token: accessToken,
        }
      );
      onMatchStarted(res.state.matchId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot start match yet");
    } finally {
      setBusy(false);
    }
  }

  if (!room) {
    return (
      <div className="grid-2" style={{ marginTop: "1.5rem", gap: "1.25rem" }}>
        <div className="dossier-panel dossier-panel--amber" style={{ padding: "1.5rem", borderRadius: 14 }}>
          <span className="badge badge-amber">
            <BookOpen size={13} /> HOST NEW CASEFILE
          </span>
          <h2 className="font-display" style={{ margin: "0.75rem 0 0.35rem" }}>
            Select Mystery Story Pack
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginBottom: "1rem" }}>
            Pick a case, create a private lobby code, and invite players to investigate together.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginBottom: "1.25rem" }}>
            {stories.map((story) => {
              const active = selectedStoryId === story.id;
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setSelectedStoryId(story.id)}
                  style={{
                    textAlign: "left",
                    padding: "0.85rem 1rem",
                    borderRadius: 10,
                    cursor: "pointer",
                    transition: "border-color 0.15s ease, background 0.15s ease",
                    background: active ? "rgba(245, 158, 11, 0.14)" : "var(--bg-elevated)",
                    border: active ? "1px solid var(--accent-amber)" : "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <strong style={{ fontSize: "0.95rem" }}>{story.title}</strong>
                    <span className="badge badge-amber">{story.difficulty}</span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 4 }}>
                    {story.genre} • {story.settingIntro}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-amber"
            style={{ width: "100%", padding: "0.8rem" }}
            disabled={busy}
            onClick={handleCreateRoom}
          >
            {busy ? "Creating Room..." : "Create Private Briefing Room"}
          </button>
        </div>

        <div
          className="dossier-panel"
          style={{
            padding: "1.5rem",
            borderRadius: 14,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span className="badge badge-emerald">
              <Users size={13} /> JOIN FRIEND&apos;S LOBBY
            </span>
            <h2 className="font-display" style={{ margin: "0.75rem 0 0.35rem" }}>
              Enter Invite Code
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginBottom: "1.15rem" }}>
              Enter the 6-character code from the room host to join the suspect lineup.
            </p>

            <form onSubmit={handleJoinRoom} style={{ display: "flex", gap: "0.65rem" }}>
              <input
                className="input-field font-mono"
                placeholder="X9K2LP"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                style={{ textTransform: "uppercase", fontSize: "1.1rem", letterSpacing: "0.18em" }}
                required
              />
              <button type="submit" className="btn btn-amber" disabled={busy}>
                {busy ? "Joining..." : "Join"}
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
              marginTop: "1.75rem",
              padding: "1rem",
              borderRadius: 10,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid var(--border-subtle)",
              fontSize: "0.84rem",
              color: "var(--text-secondary)",
              lineHeight: 1.6,
            }}
          >
            <strong style={{ color: "var(--text-primary)" }}>How a Case Plays Out:</strong>
            <br />
            1. Each detective receives a role, a 3-slot timeline, and a secret (1 culprit; others have smaller secrets).
            <br />
            2. Everyone gets <strong>2 Investigation Points</strong> to search rooms, share evidence, and call out <strong>CONTRADICTION!</strong> before final accusation.
          </div>
        </div>
      </div>
    );
  }

  const isHost = room.hostUserId === user.id;
  const myMember = room.members.find((m) => m.userId === user.id);
  const amReady = Boolean(myMember?.isReady);
  const currentStory = stories.find((s) => s.id === room.storyId);
  const readyCount = room.members.filter((m) => m.isReady).length;

  return (
    <div
      className="dossier-panel dossier-panel--amber"
      style={{ padding: "1.6rem", marginTop: "1.5rem", borderRadius: 14 }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "1rem",
          alignItems: "center",
          paddingBottom: "1.15rem",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span className="badge badge-amber">BRIEFING LOBBY</span>
            <span className="badge badge-emerald">
              {readyCount} / {room.members.length} READY
            </span>
          </div>
          <h2 className="font-display" style={{ margin: "0.45rem 0 0.2rem" }}>
            {currentStory?.title ?? room.storyId}
          </h2>
          <span style={{ color: "var(--text-secondary)", fontSize: "0.88rem" }}>
            {currentStory?.settingIntro}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <div
            className="font-mono"
            style={{
              padding: "0.55rem 1rem",
              borderRadius: 10,
              background: "#0b0d12",
              border: "1px dashed var(--accent-amber)",
              fontSize: "1.15rem",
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
        <div style={{ marginTop: "1.15rem" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.5rem" }}>
            HOST STORY SWITCHER
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {stories.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`btn ${room.storyId === s.id ? "btn-amber" : "btn-ghost"}`}
                style={{ padding: "0.45rem 0.8rem", fontSize: "0.82rem" }}
                disabled={busy}
                onClick={() => handleChangeStory(s.id)}
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: "1.4rem" }}>
        <h3 style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
          PLAYERS IN ROOM ({room.members.length} / {currentStory?.maxPlayers ?? 4})
        </h3>
        <div className="grid-2" style={{ gap: "0.75rem" }}>
          {room.members.map((member) => {
            const isMe = member.userId === user.id;
            return (
              <div
                key={member.userId}
                style={{
                  padding: "0.9rem 1rem",
                  borderRadius: 10,
                  background: "var(--bg-elevated)",
                  border: member.isReady
                    ? "1px solid rgba(16, 185, 129, 0.45)"
                    : "1px solid var(--border-subtle)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "0.95rem" }}>{member.displayName}</strong>
                  {isMe && <span className="badge badge-amber">YOU</span>}
                  {member.userId === room.hostUserId && (
                    <span className="badge badge-amber">HOST</span>
                  )}
                </div>

                {isMe ? (
                  <button
                    type="button"
                    className={`btn ${amReady ? "btn-amber" : "btn-ghost"}`}
                    style={{ padding: "0.4rem 0.75rem", fontSize: "0.8rem" }}
                    disabled={busy}
                    onClick={handleToggleReady}
                  >
                    {amReady ? (
                      <>
                        <CheckCircle2 size={14} /> Ready
                      </>
                    ) : (
                      <>
                        <Clock size={14} /> Click to Ready
                      </>
                    )}
                  </button>
                ) : (
                  <span className={`badge ${member.isReady ? "badge-emerald" : "badge-crimson"}`}>
                    {member.isReady ? (
                      <>
                        <CheckCircle2 size={12} /> READY
                      </>
                    ) : (
                      <>
                        <Clock size={12} /> NOT READY
                      </>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="badge badge-crimson" style={{ marginTop: "1rem" }}>
          <ShieldAlert size={13} /> {error}
        </div>
      )}

      <div
        style={{
          marginTop: "1.5rem",
          paddingTop: "1.15rem",
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <button
          type="button"
          className={`btn ${amReady ? "btn-ghost" : "btn-amber"}`}
          disabled={busy}
          onClick={handleToggleReady}
        >
          <CheckCircle2 size={15} /> {amReady ? "Unready" : "I'm Ready"}
        </button>

        {isHost && (
          <button
            type="button"
            className="btn btn-amber"
            disabled={busy || room.members.length < 2}
            onClick={handleStartMatch}
          >
            <Play size={16} /> Deal Dossiers &amp; Begin Case
          </button>
        )}
      </div>
    </div>
  );
};
