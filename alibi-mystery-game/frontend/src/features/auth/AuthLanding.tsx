import React, { useState } from "react";
import { Fingerprint, KeyRound, Sparkles, UserPlus } from "lucide-react";
import { apiFetch } from "../../lib/api";

export interface SessionUser {
  id: string;
  email?: string | null;
  displayName: string;
  isGuest: boolean;
  avatarSeed: string;
  detectiveRating: number;
  culpritRating: number;
}

interface Props {
  onAuthenticated: (payload: { accessToken: string; csrfToken: string; user: SessionUser }) => void;
}

export const AuthLanding: React.FC<Props> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<"guest" | "login" | "register">("guest");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "guest") {
        const res = await apiFetch<{ accessToken: string; csrfToken: string; user: SessionUser }>(
          "/api/auth/guest",
          {
            method: "POST",
            body: { displayName: displayName || "Detective" },
          }
        );
        onAuthenticated(res);
      } else if (mode === "login") {
        const res = await apiFetch<{ accessToken: string; csrfToken: string; user: SessionUser }>(
          "/api/auth/login",
          {
            method: "POST",
            body: { email, password },
          }
        );
        onAuthenticated(res);
      } else {
        const res = await apiFetch<{ accessToken: string; csrfToken: string; user: SessionUser }>(
          "/api/auth/register",
          {
            method: "POST",
            body: { email, displayName, password },
          }
        );
        onAuthenticated(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 520, margin: "4rem auto", padding: "0 1rem" }}>
      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <span className="badge badge-amber" style={{ marginBottom: "0.75rem" }}>
          <Fingerprint size={14} /> CASEFILE MULTIPLAYER ENGINE
        </span>
        <h1 className="font-display" style={{ fontSize: "2.8rem", margin: "0.25rem 0", color: "#fbbf24" }}>
          ALIBI
        </h1>
        <p style={{ color: "var(--text-secondary)", margin: 0, lineHeight: 1.55 }}>
          Search the crime scene. Catch timeline contradictions. Expose the culprit before the midpoint twist flips the board.
        </p>
      </div>

      <div className="dossier-panel dossier-panel--amber" style={{ padding: "1.6rem" }}>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.35rem" }}>
          <button
            type="button"
            className={`btn ${mode === "guest" ? "btn-amber" : "btn-ghost"}`}
            style={{ flex: 1 }}
            onClick={() => setMode("guest")}
          >
            <Sparkles size={15} /> Quick Guest
          </button>
          <button
            type="button"
            className={`btn ${mode === "login" ? "btn-amber" : "btn-ghost"}`}
            style={{ flex: 1 }}
            onClick={() => setMode("login")}
          >
            <KeyRound size={15} /> Sign In
          </button>
          <button
            type="button"
            className={`btn ${mode === "register" ? "btn-amber" : "btn-ghost"}`}
            style={{ flex: 1 }}
            onClick={() => setMode("register")}
          >
            <UserPlus size={15} /> Register
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.95rem" }}>
          {(mode === "guest" || mode === "register") && (
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: 6 }}>
                Detective Alias
              </label>
              <input
                className="input-field"
                placeholder="e.g. Inspector Enima"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                minLength={2}
                maxLength={30}
              />
            </div>
          )}

          {(mode === "login" || mode === "register") && (
            <>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: 6 }}>
                  Email
                </label>
                <input
                  className="input-field"
                  type="email"
                  placeholder="detective@agency.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: 6 }}>
                  Passphrase (12+ chars)
                </label>
                <input
                  className="input-field"
                  type="password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === "register" ? 12 : 1}
                />
              </div>
            </>
          )}

          {error && (
            <div className="badge badge-crimson" style={{ padding: "0.55rem 0.8rem", borderRadius: 8 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-amber" disabled={loading} style={{ marginTop: "0.35rem" }}>
            {loading
              ? "Opening Casefile..."
              : mode === "guest"
              ? "Enter Lobby as Guest"
              : mode === "login"
              ? "Access Agency Dossier"
              : "Create Detective Account"}
          </button>
        </form>
      </div>
    </div>
  );
};
