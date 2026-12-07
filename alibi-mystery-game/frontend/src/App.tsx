import React, { useEffect, useState } from "react";
import { Fingerprint, LogOut } from "lucide-react";
import { io, Socket } from "socket.io-client";
import { AuthLanding, SessionUser } from "./features/auth/AuthLanding";
import { InvestigationBoard } from "./features/board/InvestigationBoard";
import { LobbyHub } from "./features/lobby/LobbyHub";
import { apiFetch } from "./lib/api";
import { ContradictionEvent, LobbyRoom, MatchViewState } from "./types/game";

export const App: React.FC = () => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [room, setRoom] = useState<LobbyRoom | null>(null);
  const [match, setMatch] = useState<MatchViewState | null>(null);
  const [latestContradiction, setLatestContradiction] = useState<ContradictionEvent | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!accessToken) {
      socket?.disconnect();
      setSocket(null);
      return;
    }

    const s = io({
      auth: { token: accessToken },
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
      setMatch(nextMatch);
    });

    s.on("match:contradiction", (event: ContradictionEvent) => {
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
      socket.emit("room:subscribe", room.inviteCode);
    }
  }, [socket, room?.inviteCode]);

  useEffect(() => {
    if (socket && match?.matchId) {
      socket.emit("match:subscribe", match.matchId);
    }
  }, [socket, match?.matchId]);

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAccessToken(null);
    setUser(null);
    setRoom(null);
    setMatch(null);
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
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <Fingerprint size={22} color="#fbbf24" />
          <strong className="font-display" style={{ fontSize: "1.3rem", color: "#fbbf24" }}>
            ALIBI
          </strong>
          <span className="badge badge-amber">NOIR DEDUCTION ENGINE</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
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
