import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  FastForward,
  Flame,
  Gavel,
  MapPin,
  MessageSquare,
  Search,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { noirAudio } from "../../lib/sound";
import { ContradictionEvent, MatchViewState } from "../../types/game";

interface Props {
  match: MatchViewState;
  accessToken: string;
  latestContradiction: ContradictionEvent | null;
  onStateUpdated: (next: MatchViewState) => void;
  onLeaveToLobby: () => void;
}

export const InvestigationBoard: React.FC<Props> = ({
  match,
  accessToken,
  latestContradiction,
  onStateUpdated,
  onLeaveToLobby,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [selectedClueId, setSelectedClueId] = useState<string>("");
  const [targetUserId, setTargetUserId] = useState<string>("");
  const [targetSlot, setTargetSlot] = useState<"9:15" | "9:30" | "9:45">("9:30");
  const [contradictionNote, setContradictionNote] = useState("");
  const [accuseUserId, setAccuseUserId] = useState(match.me.myAccusation.accusedUserId ?? "");
  const [accuseMethodId, setAccuseMethodId] = useState(match.me.myAccusation.accusedMethodId ?? "");
  const [accuseClueId, setAccuseClueId] = useState(match.me.myAccusation.accusedClueId ?? "");
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(match.phaseEndsAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [match.phaseEndsAt]);

  const mePlayer = match.players.find((p) => p.userId === match.me.userId)!;

  async function runAction(path: string, body?: unknown) {
    setActionError(null);
    try {
      const res = await apiFetch<{ state: MatchViewState }>(`/api/game/matches/${match.matchId}/${path}`, {
        method: "POST",
        token: accessToken,
        body,
      });
      if (path === "investigate") noirAudio.playSfx("clue");
      else if (path === "share-clue") noirAudio.playSfx("share");
      else if (path === "contradict") noirAudio.playSfx("contradiction");
      else if (path === "accuse") noirAudio.playSfx("accuse");
      else if (res.state.phase === "TWIST") noirAudio.playSfx("twist");
      else if (res.state.phase === "REVEAL") noirAudio.playSfx("reveal");
      onStateUpdated(res.state);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem", marginTop: "1rem" }}>
      {/* TOP CASE HEADER & PHASE BAR */}
      <div
        className="dossier-panel dossier-panel--amber"
        style={{
          padding: "1rem 1.35rem",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <span className="badge badge-amber">PHASE: {match.phase}</span>
            <span className="font-mono" style={{ color: "#fbbf24", fontWeight: 700 }}>
              {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </span>
            <span className={`badge ${match.me.isCulprit ? "badge-crimson" : "badge-emerald"}`}>
              {match.me.isCulprit ? "SECRET ROLE: CULPRIT" : "ROLE: INVESTIGATOR"}
            </span>
          </div>
          <h2 className="font-display" style={{ margin: "0.35rem 0 0.2rem", fontSize: "1.35rem" }}>
            {match.story.title} â€” You are {mePlayer.character.name} ({mePlayer.character.roleTitle})
          </h2>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            {match.story.incidentReport}
          </p>
        </div>

        {match.phase !== "REVEAL" && (
          <button type="button" className="btn btn-ghost" onClick={() => runAction("advance")}>
            <FastForward size={15} /> Next Phase
          </button>
        )}
      </div>

      {/* DRAMATIC CONTRADICTION SLAM BANNER */}
      {latestContradiction && (
        <div className="contradiction-banner" style={{ padding: "1rem 1.35rem", borderRadius: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <Flame size={22} color="#fca5a5" />
            <strong className="font-display" style={{ fontSize: "1.15rem", color: "#fff" }}>
              CONTRADICTION SLAMMED BY {latestContradiction.challengerName.toUpperCase()}!
            </strong>
          </div>
          <p style={{ margin: "0.4rem 0 0", fontSize: "0.92rem", color: "#fee2e2" }}>
            <strong>{latestContradiction.targetCharacterName}</strong>&apos;s{" "}
            <span className="font-mono">[{latestContradiction.timeSlot}]</span> alibi was challenged using{" "}
            <strong>{latestContradiction.clueTitle}</strong>: &ldquo;{latestContradiction.statementNote}&rdquo;
          </p>
        </div>
      )}

      {/* MIDPOINT FORENSIC TWIST ALERT */}
      {match.story.midpointTwist && (
        <div
          style={{
            padding: "1rem 1.35rem",
            borderRadius: 12,
            background: "rgba(245, 158, 11, 0.14)",
            border: "1px solid var(--accent-amber)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24", fontWeight: 700 }}>
            <AlertTriangle size={18} /> {match.story.midpointTwist.headline}
          </div>
          <p style={{ margin: "0.35rem 0 0", fontSize: "0.9rem", color: "var(--text-primary)" }}>
            {match.story.midpointTwist.detail}
          </p>
        </div>
      )}

      {actionError && (
        <div className="badge badge-crimson" style={{ alignSelf: "flex-start", padding: "0.5rem 0.85rem" }}>
          <ShieldAlert size={14} /> {actionError}
        </div>
      )}

      {/* FINAL CASE REVEAL MODAL / PANEL */}
      {match.phase === "REVEAL" && match.reveal && (
        <div className="dossier-panel dossier-panel--amber" style={{ padding: "1.6rem" }}>
          <span className="badge badge-crimson">CASE CLOSED â€¢ OFFICIAL BREAKDOWN</span>
          <h2 className="font-display" style={{ fontSize: "1.7rem", margin: "0.5rem 0" }}>
            The Culprit Was{" "}
            {match.players.find((p) => p.userId === match.reveal!.culpritUserId)?.character.name}!
          </h2>
          <p style={{ fontSize: "0.98rem", lineHeight: 1.6, color: "var(--text-primary)" }}>
            {match.reveal.explanation}
          </p>

          <div className="grid-2" style={{ marginTop: "1.25rem" }}>
            {match.players.map((p) => (
              <div
                key={p.userId}
                style={{
                  padding: "0.95rem",
                  borderRadius: 10,
                  background: "var(--bg-elevated)",
                  border: p.isCulprit ? "1px solid var(--accent-crimson)" : "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>
                    {p.displayName} ({p.character.name})
                  </strong>
                  <span className="badge badge-amber">{p.score ?? 0} PTS</span>
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: 6 }}>
                  {p.isCulprit ? "Motive: " : "Petty Secret: "}
                  {p.character.secretNote}
                </div>
              </div>
            ))}
          </div>

          <button type="button" className="btn btn-amber" style={{ marginTop: "1.25rem" }} onClick={onLeaveToLobby}>
            Return to Briefing Lobby
          </button>
        </div>
      )}

      {/* MAIN TWO-COLUMN GAMEPLAY WORKSPACE */}
      <div className="board-layout">
        {/* LEFT COLUMN: FLOOR PLAN, DOSSIER & ALIBI TIMELINE */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          {/* PRIVATE DOSSIER CARD */}
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="badge badge-amber">YOUR PRIVATE DOSSIER</span>
              <span className="font-mono" style={{ fontSize: "0.82rem", color: "#fbbf24" }}>
                Investigation Points: {match.me.investigationPoints} / 2
              </span>
            </div>
            <p style={{ margin: "0.65rem 0 0.4rem", fontSize: "0.88rem", color: "var(--text-primary)" }}>
              <strong>Witness Snippet:</strong> {mePlayer.character.witnessSnippet}
            </p>
            <p style={{ margin: 0, fontSize: "0.88rem", color: match.me.isCulprit ? "#fca5a5" : "#fde68a" }}>
              <strong>{match.me.isCulprit ? "Your Murder Motive:" : "Your Petty Secret (Hide This!):"}</strong>{" "}
              {mePlayer.character.secretNote}
            </p>
          </div>

          {/* INTERACTIVE 2D CRIME SCENE FLOOR PLAN */}
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <strong className="font-display" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <MapPin size={16} color="#fbbf24" /> CRIME SCENE FLOOR PLAN
              </strong>
              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                Click a room to spend 1 Investigation Point
              </span>
            </div>

            <div className="floorplan-canvas">
              {match.story.rooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  className="room-node"
                  style={{ left: `${room.x}%`, top: `${room.y}%` }}
                  disabled={match.me.investigationPoints <= 0 || match.phase === "REVEAL"}
                  onClick={() => runAction("investigate", { roomId: room.id })}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "0.8rem", color: "#fbbf24" }}>{room.name}</strong>
                    <Search size={12} color="#9ca3af" />
                  </div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", marginTop: 2 }}>
                    {room.subtitle}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* SUSPECT TIMELINE MATRIX */}
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <strong className="font-display">SUSPECT ALIBI TIMELINES</strong>
            <div style={{ overflowX: "auto", marginTop: "0.75rem" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}>
                    <th style={{ textAlign: "left", padding: "0.5rem" }}>Suspect</th>
                    {match.story.timeSlots.map((slot) => (
                      <th key={slot} style={{ textAlign: "left", padding: "0.5rem" }} className="font-mono">
                        {slot}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {match.players.map((p) => (
                    <tr key={p.userId} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                      <td style={{ padding: "0.55rem", fontWeight: 600 }}>
                        <span style={{ color: p.character.color }}>{p.character.name}</span>
                        <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>{p.displayName}</div>
                      </td>
                      {match.story.timeSlots.map((slot) => (
                        <td key={slot} style={{ padding: "0.55rem", color: "var(--text-primary)" }}>
                          {p.character.alibiTimeline[slot]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: CLUE NOTEBOOK, CONTRADICTION SLAM, ACCUSATION & CHAT */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          {/* CLUE NOTEBOOK */}
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong className="font-display">EVIDENCE NOTEBOOK ({match.clues.length})</strong>
              {match.me.canTamperClue && (
                <span className="badge badge-crimson">1 CULPRIT TAMPER READY</span>
              )}
            </div>

            {match.clues.length === 0 ? (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: "0.75rem 0 0" }}>
                No clues uncovered yet. Search rooms on the floor plan or wait for teammates to share evidence.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginTop: "0.75rem" }}>
                {match.clues.map((clue) => (
                  <div
                    key={clue.id}
                    style={{
                      padding: "0.75rem",
                      borderRadius: 10,
                      background: "var(--bg-elevated)",
                      border: clue.isShared
                        ? "1px solid rgba(16, 185, 129, 0.35)"
                        : "1px solid var(--border-subtle)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <strong style={{ fontSize: "0.88rem" }}>{clue.title}</strong>
                      <div style={{ display: "flex", gap: 6 }}>
                        <span className="badge badge-amber">{clue.forensicTag}</span>
                        <span className={`badge ${clue.isShared ? "badge-emerald" : "badge-crimson"}`}>
                          {clue.isShared ? <Eye size={11} /> : <EyeOff size={11} />}
                          {clue.isShared ? "SHARED" : "PRIVATE"}
                        </span>
                      </div>
                    </div>
                    <p style={{ margin: "0.4rem 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                      {clue.summary}
                    </p>
                    <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.4rem" }}>
                      {!clue.isShared && clue.isFoundByMe && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                          onClick={() => runAction("share-clue", { clueId: clue.id })}
                        >
                          <Share2 size={13} /> Pin to Shared Board
                        </button>
                      )}
                      {match.me.canTamperClue && (
                        <button
                          type="button"
                          className="btn btn-crimson"
                          style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                          onClick={() => runAction("tamper", { clueId: clue.id })}
                        >
                          <Sparkles size={13} /> Forge / Smudge Clue
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SLAM CONTRADICTION PANEL */}
          {match.clues.length > 0 && match.phase !== "REVEAL" && (
            <div className="dossier-panel" style={{ padding: "1.2rem" }}>
              <strong className="font-display" style={{ color: "#fca5a5" }}>
                SLAM A CONTRADICTION
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginTop: "0.7rem" }}>
                <div className="grid-2">
                  <select
                    className="input-field"
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                  >
                    <option value="">Target Suspect...</option>
                    {match.players
                      .filter((p) => p.userId !== match.me.userId)
                      .map((p) => (
                        <option key={p.userId} value={p.userId}>
                          {p.character.name} ({p.displayName})
                        </option>
                      ))}
                  </select>

                  <select
                    className="input-field font-mono"
                    value={targetSlot}
                    onChange={(e) => setTargetSlot(e.target.value as "9:15" | "9:30" | "9:45")}
                  >
                    <option value="9:15">9:15 Alibi</option>
                    <option value="9:30">9:30 Alibi</option>
                    <option value="9:45">9:45 Alibi</option>
                  </select>
                </div>

                <select
                  className="input-field"
                  value={selectedClueId}
                  onChange={(e) => setSelectedClueId(e.target.value)}
                >
                  <option value="">Select Proof Clue Card...</option>
                  {match.clues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>

                <input
                  className="input-field"
                  placeholder="Why does this break their alibi?"
                  value={contradictionNote}
                  onChange={(e) => setContradictionNote(e.target.value)}
                />

                <button
                  type="button"
                  className="btn btn-crimson"
                  disabled={!targetUserId || !selectedClueId || contradictionNote.trim().length < 2}
                  onClick={() => {
                    runAction("contradict", {
                      targetUserId,
                      timeSlot: targetSlot,
                      clueId: selectedClueId,
                      statementNote: contradictionNote,
                    });
                    setContradictionNote("");
                  }}
                >
                  <Flame size={15} /> OBJECT! CONTRADICTION
                </button>
              </div>
            </div>
          )}

          {/* FINAL CASE THEORY ACCUSATION */}
          {match.phase !== "REVEAL" && (
            <div className="dossier-panel dossier-panel--amber" style={{ padding: "1.2rem" }}>
              <strong className="font-display" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Gavel size={16} color="#fbbf24" /> LOCK FINAL CASE THEORY
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginTop: "0.7rem" }}>
                <select
                  className="input-field"
                  value={accuseUserId}
                  onChange={(e) => setAccuseUserId(e.target.value)}
                >
                  <option value="">1. WHO is the Culprit?</option>
                  {match.players.map((p) => (
                    <option key={p.userId} value={p.userId}>
                      {p.character.name} ({p.displayName})
                    </option>
                  ))}
                </select>

                <select
                  className="input-field"
                  value={accuseMethodId}
                  onChange={(e) => setAccuseMethodId(e.target.value)}
                >
                  <option value="">2. HOW did they do it?</option>
                  {match.story.methods.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <select
                  className="input-field"
                  value={accuseClueId}
                  onChange={(e) => setAccuseClueId(e.target.value)}
                >
                  <option value="">3. WHICH CLUE proves it?</option>
                  {match.clues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="btn btn-amber"
                  disabled={!accuseUserId || !accuseMethodId || !accuseClueId}
                  onClick={() =>
                    runAction("accuse", {
                      accusedUserId: accuseUserId,
                      accusedMethodId: accuseMethodId,
                      accusedClueId: accuseClueId,
                    })
                  }
                >
                  Submit Final Case Theory
                </button>
              </div>
            </div>
          )}

                    {/* PERSISTENT CONTRADICTION CASE LOG */}
          {match.contradictions.length > 0 && (
            <div className="dossier-panel" style={{ padding: "1.2rem" }}>
              <strong className="font-display" style={{ color: "#fca5a5" }}>
                CONTRADICTION CASE LOG ({match.contradictions.length})
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", marginTop: "0.7rem" }}>
                {match.contradictions.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      padding: "0.65rem 0.8rem",
                      borderRadius: 8,
                      background: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                      fontSize: "0.82rem",
                    }}
                  >
                    <div>
                      <strong>{c.challengerName}</strong> challenged{" "}
                      <strong>{c.targetCharacterName}</strong>{" "}
                      <span className="font-mono">[{c.timeSlot}]</span> with{" "}
                      <span style={{ color: "#fbbf24" }}>{c.clueTitle}</span>
                    </div>
                    <div style={{ color: "var(--text-secondary)", marginTop: 3 }}>
                      &ldquo;{c.statementNote}&rdquo;
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* IN-GAME INTERROGATION LOG */}
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <strong className="font-display" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <MessageSquare size={15} color="#fbbf24" /> INTERROGATION TRANSCRIPT
            </strong>
            <div
              style={{
                maxHeight: 190,
                overflowY: "auto",
                margin: "0.7rem 0",
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
              }}
            >
              {match.messages.length === 0 ? (
                <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  Compare timelines here or over Discord voice...
                </span>
              ) : (
                match.messages.map((msg) => (
                  <div key={msg.id} style={{ fontSize: "0.84rem" }}>
                    <strong style={{ color: msg.characterColor }}>{msg.characterName}: </strong>
                    <span>{msg.body}</span>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                runAction("chat", { body: chatInput });
                setChatInput("");
              }}
              style={{ display: "flex", gap: "0.5rem" }}
            >
              <input
                className="input-field"
                placeholder="Question a suspect or state your alibi..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <button type="submit" className="btn btn-ghost">
                <Send size={15} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};


