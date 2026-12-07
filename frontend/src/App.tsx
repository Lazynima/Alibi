import React, { useEffect, useState } from "react";
import { Fingerprint, LogOut, Music, Volume2, VolumeX } from "lucide-react";
import { io, Socket } from "socket.io-client";
import { AuthLanding, SessionUser } from "./features/auth/AuthLanding";
import { InvestigationBoard } from "./features/board/InvestigationBoard";
import { LobbyHub } from "./features/lobby/LobbyHub";
import { API_BASE_URL, apiFetch } from "./lib/api";
import { noirAudio } from "./lib/sound";
import { ContradictionEvent, LobbyRoom, MatchViewState } from "./types/game";

export const App: React.FC = () => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [room, setRoom] = useState<LobbyRoom | null>(null);
  const [match, setMatch] = useState<MatchViewState | null>(null);
  const [latestContradiction, setLatestContradiction] = useState<ContradictionEvent | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [muted, setMuted] = useState<boolean>(noirAudio.isMuted());
  const [musicOn, setMusicOn] = useState<boolean>(noirAudio.isMusicEnabled());

  useEffect(() => {
    if (musicOn && !muted) {
      noirAudio.startMusic();
    } else {
      noirAudio.stopMusic();
    }
  }, [musicOn, muted]);

  useEffect(() => {
    if (!accessToken) {
      socket?.disconnect();
      setSocket(null);
      return;
    }

    const s = io(API_BASE_URL, {
      auth: { token: accessToken },
    });

    s.on("connect", () => {
      if (room?.inviteCode) {
        s.emit("room:subscribe", room.inviteCode.toUpperCase());
      }
      if (match?.matchId) {
        s.emit("match:subscribe", match.matchId);
      }
    });

    s.on("room:state", (nextRoom: LobbyRoom) => {
      setRoom(nextRoom);
    });

    s.on("room:started", async ({ matchId }: { matchId: string }) => {
      const res = await apiFetch<{ state: MatchViewState }>(`/api/game/matches/${matchId}`, {
        token: accessToken,
      });
      setMatch(res.state);
    });

    s.on("match:state", (nextMatch: MatchViewState) => {
      if (nextMatch.phase === "REVEAL") {
        noirAudio.playSfx("reveal");
      } else if (nextMatch.phase === "TWIST") {
        noirAudio.playSfx("twist");
      }
      setMatch(nextMatch);
    });

    s.on("match:contradiction", (event: ContradictionEvent) => {
      noirAudio.playSfx("contradiction");
      setLatestContradiction(event);
      setTimeout(() => setLatestContradiction(null), 9000);
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [accessToken]);

  useEffect(() => {
    if (socket && room?.inviteCode) {
      socket.emit("room:subscribe", room.inviteCode.toUpperCase());
    }
  }, [socket, room?.inviteCode]);

  useEffect(() => {
    if (!accessToken || !room?.activeMatchId || match?.matchId === room.activeMatchId) {
      return;
    }

    let cancelled = false;
    apiFetch<{ state: MatchViewState }>(`/api/game/matches/${room.activeMatchId}`, {
      token: accessToken,
    })
      .then((res) => {
        if (!cancelled) {
          setMatch(res.state);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [accessToken, room?.activeMatchId, match?.matchId]);

  useEffect(() => {
    if (socket && match?.matchId) {
      socket.emit("match:subscribe", match.matchId);
    }
  }, [socket, match?.matchId]);

  function handleSubscribeRoom(inviteCode: string) {
    if (socket && inviteCode) {
      socket.emit("room:subscribe", inviteCode.toUpperCase());
    }
  }

  async function handleLogout() {
    noirAudio.stopMusic();
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAccessToken(null);
    setUser(null);
    setRoom(null);
    setMatch(null);
  }

  function handleToggleMute() {
    const nextMuted = !muted;
    noirAudio.setMuted(nextMuted);
    setMuted(nextMuted);
  }

  function handleToggleMusic() {
    const enabled = noirAudio.toggleMusic();
    setMusicOn(enabled);
  }

  if (!user || !accessToken) {
    return (
      <AuthLanding
        onAuthenticated={({ accessToken: token, user: nextUser }) => {
          setAccessToken(token);
          setUser(nextUser);
        }}
      />
    );
  }

  return (
    <div className="case-shell">
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0.75rem 1rem",
          borderBottom: "1px solid var(--border-subtle)",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <Fingerprint size={22} color="#fbbf24" />
          <strong className="font-display" style={{ fontSize: "1.3rem", color: "#fbbf24" }}>
            ALIBI
          </strong>
          <span className="badge badge-amber">NOIR DEDUCTION ENGINE</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <button
            type="button"
            className={`btn ${musicOn && !muted ? "btn-amber" : "btn-ghost"}`}
            style={{ padding: "0.45rem 0.75rem", fontSize: "0.8rem" }}
            onClick={handleToggleMusic}
          >
            <Music size={14} /> {musicOn && !muted ? "Music On" : "Music Off"}
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: "0.45rem 0.75rem", fontSize: "0.8rem" }}
            onClick={handleToggleMute}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            {muted ? "Muted" : "Sound On"}
          </button>

          <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
            Agent <strong style={{ color: "var(--text-primary)" }}>{user.displayName}</strong>
          </span>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </header>

      {match ? (
        <InvestigationBoard
          match={match}
          accessToken={accessToken}
          latestContradiction={latestContradiction}
          onStateUpdated={setMatch}
          onLeaveToLobby={() => {
            setMatch(null);
            setRoom(null);
          }}
        />
      ) : (
        <LobbyHub
          user={user}
          accessToken={accessToken}
          room={room}
          onRoomUpdated={setRoom}
          onSubscribeRoom={handleSubscribeRoom}
          onMatchStarted={async (matchId) => {
            const res = await apiFetch<{ state: MatchViewState }>(`/api/game/matches/${matchId}`, {
              token: accessToken,
            });
            setMatch(res.state);
          }}
        />
      )}
    </div>
  );
};

