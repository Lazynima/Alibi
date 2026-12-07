import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FastForward,
  Flame,
  Gavel,
  Link2,
  MapPin,
  MessageSquare,
  NotebookPen,
  Search,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { noirAudio } from "../../lib/sound";
import { ClueCard, ContradictionEvent, MatchViewState } from "../../types/game";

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
  const [notebookClues, setNotebookClues] = useState<ClueCard[]>(match.clues);
  const [openClueId, setOpenClueId] = useState<string | null>(null);
  const [customNotes, setCustomNotes] = useState<Record<string, string>>({});
  const [selectedLinkIds, setSelectedLinkIds] = useState<string[]>([]);
  const [showWrongLinkModal, setShowWrongLinkModal] = useState(false);
  const [seenLinkId, setSeenLinkId] = useState<string | null>(null);
  const [selectedClueId, setSelectedClueId] = useState<string>("");
  const [targetUserId, setTargetUserId] = useState<string>("");
  const [targetSlot, setTargetSlot] = useState<"9:15" | "9:30" | "9:45">("9:30");
  const [contradictionNote, setContradictionNote] = useState("");
  const [accuseUserId, setAccuseUserId] = useState(match.me.myAccusation.accusedUserId ?? "");
  const [accuseMethodId, setAccuseMethodId] = useState(match.me.myAccusation.accusedMethodId ?? "");
  const [accuseClueId, setAccuseClueId] = useState(match.me.myAccusation.accusedClueId ?? "");
  const [actionError, setActionError] = useState<string | null>(null);

  // Merge incoming clues into persistent notebook so previously found evidence never disappears
  useEffect(() => {
    setNotebookClues((prev) => {
      const map = new Map<string, ClueCard>();
      for (const item of prev) map.set(item.id, item);
      for (const incoming of match.clues) {
        const existing = map.get(incoming.id);
        map.set(incoming.id, existing ? { ...existing, ...incoming } : incoming);
      }
      return Array.from(map.values());
    });
  }, [match.clues]);

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(match.phaseEndsAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [match.phaseEndsAt]);

  useEffect(() => {
    if (!match.matchId || !accessToken) return;
    const poll = window.setInterval(() => {
      apiFetch<{ state: MatchViewState }>(`/api/game/matches/${match.matchId}`, {
        token: accessToken,
      })
        .then((res) => {
          onStateUpdated(res.state);
        })
        .catch(() => {});
    }, 2000);
    return () => clearInterval(poll);
  }, [match.matchId, accessToken]);

  useEffect(() => {
    const linkRes = match.latestLinkResult;
    if (!linkRes || linkRes.id === seenLinkId) return;
    setSeenLinkId(linkRes.id);
    if (!linkRes.isMatch) {
      noirAudio.playSfx("wrongLink");
      setShowWrongLinkModal(true);
    } else {
      noirAudio.playSfx("clue");
    }
  }, [match.latestLinkResult, seenLinkId]);

  const mePlayer = match.players.find((p) => p.userId === match.me.userId)!;
  const activeContradiction = latestContradiction ?? match.latestContradiction ?? null;
  const slotOneClue = notebookClues.find((c) => c.id === selectedLinkIds[0]) ?? null;
  const slotTwoClue = notebookClues.find((c) => c.id === selectedLinkIds[1]) ?? null;

  function handleToggleOpenClue(clueId: string) {
    noirAudio.playSfx("click");
    setOpenClueId((prev) => (prev === clueId ? null : clueId));
  }

  function toggleLinkSelection(clueId: string) {
    noirAudio.playSfx("click");
    setSelectedLinkIds((prev) => {
      if (prev.includes(clueId)) return prev.filter((id) => id !== clueId);
      if (prev.length >= 2) return [prev[1]!, clueId];
      return [...prev, clueId];
    });
  }

  async function runAction(path: string, body?: unknown) {
    noirAudio.playSfx("click");
    setActionError(null);
    try {
      const res = await apiFetch<{ state: MatchViewState }>(
        `/api/game/matches/${match.matchId}/${path}`,
        {
          method: "POST",
          token: accessToken,
          body,
        }
      );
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
      {/* MISMATCHED EVIDENCE LINK OVERLAY */}
      {showWrongLinkModal && match.latestLinkResult && !match.latestLinkResult.isMatch && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(5, 7, 12, 0.84)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 60,
            padding: "1rem",
          }}
        >
          <div
            className="dossier-panel"
            style={{
              maxWidth: 460,
              width: "100%",
              padding: "1.5rem",
              border: "1px solid rgba(239, 68, 68, 0.65)",
              background: "#160d12",
              borderRadius: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", color: "#fca5a5" }}>
              <XCircle size={24} />
              <h3 className="font-display" style={{ margin: 0, fontSize: "1.3rem" }}>
                MISMATCHED EVIDENCE LINK
              </h3>
            </div>
            <p style={{ margin: "0.75rem 0", fontSize: "0.9rem", color: "var(--text-primary)", lineHeight: 1.5 }}>
              {match.latestLinkResult.insight}
            </p>
            <div className="badge badge-crimson" style={{ marginBottom: "1rem" }}>
              LINK TRIES REMAINING: {match.me.linkTriesRemaining} / 2
            </div>
            <div>
              <button
                type="button"
                className="btn btn-crimson"
                style={{ width: "100%" }}
                onClick={() => {
                  noirAudio.playSfx("click");
                  setShowWrongLinkModal(false);
                }}
              >
                Dismiss &amp; Re-Examine Clues
              </button>
            </div>
          </div>
        </div>
      )}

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
            {match.story.title} — You are {mePlayer.character.name} ({mePlayer.character.roleTitle})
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

      {/* ALL-PLAYER CONTRADICTION / OBJECTION BANNER */}
      {activeContradiction && (
        <div className="contradiction-banner" style={{ padding: "1rem 1.35rem", borderRadius: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <Flame size={22} color="#fca5a5" />
            <strong className="font-display" style={{ fontSize: "1.15rem", color: "#fff" }}>
              OBJECTION! CONTRADICTION SLAMMED BY {activeContradiction.challengerName.toUpperCase()}!
            </strong>
          </div>
          <p style={{ margin: "0.4rem 0 0", fontSize: "0.92rem", color: "#fee2e2" }}>
            <strong>{activeContradiction.targetCharacterName}</strong>&apos;s{" "}
            <span className="font-mono">[{activeContradiction.timeSlot}]</span> alibi was challenged using{" "}
            <strong>{activeContradiction.clueTitle}</strong>: &ldquo;{activeContradiction.statementNote}&rdquo;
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

      {/* FINAL CASE REVEAL PANEL */}
      {match.phase === "REVEAL" && match.reveal && (
        <div className="dossier-panel dossier-panel--amber" style={{ padding: "1.6rem" }}>
          <span className="badge badge-crimson">CASE CLOSED • OFFICIAL BREAKDOWN</span>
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
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <span className="badge badge-amber">YOUR PRIVATE DOSSIER</span>
              <span className="font-mono" style={{ fontSize: "0.82rem", color: "#fbbf24" }}>
                Search Pts: {match.me.investigationPoints}/2 • Link Tries: {match.me.linkTriesRemaining}/2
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
                Click a room to collect evidence into your permanent notebook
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

        {/* RIGHT COLUMN: PERSISTENT EVIDENCE NOTEBOOK, 2-SLOT LINK BENCH, CONTRADICTION & CHAT */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <strong className="font-display" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <NotebookPen size={16} color="#facc15" /> EVIDENCE NOTEBOOK ({notebookClues.length})
              </strong>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span className="badge badge-amber">LINKS: {match.me.linkTriesRemaining}/2</span>
                {match.me.canTamperClue && (
                  <span className="badge badge-crimson">1 CULPRIT TAMPER READY</span>
                )}
              </div>
            </div>

            {/* 2 VISUAL EVIDENCE CHOOSING SLOTS */}
            <div style={{ marginTop: "0.8rem" }}>
              <div style={{ fontSize: "0.75rem", color: "#fde047", marginBottom: "0.45rem", fontWeight: 600 }}>
                EVIDENCE LINK SLOTS (SELECT 2 TO TEST CONNECTION)
              </div>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <div className={`link-slot-box ${slotOneClue ? "link-slot-box--filled" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="font-mono" style={{ fontSize: "0.72rem", color: "#facc15" }}>
                      SLOT 01
                    </span>
                    {slotOneClue && (
                      <button
                        type="button"
                        onClick={() => toggleLinkSelection(slotOneClue.id)}
                        style={{ background: "none", border: "none", color: "#fde047", cursor: "pointer", padding: 0 }}
                        title="Remove from Slot 01"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: "0.82rem", fontWeight: 600, marginTop: 3, color: slotOneClue ? "#fef08a" : "var(--text-secondary)" }}>
                    {slotOneClue ? slotOneClue.title : "Pick first clue..."}
                  </div>
                </div>

                <div className={`link-slot-box ${slotTwoClue ? "link-slot-box--filled" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="font-mono" style={{ fontSize: "0.72rem", color: "#facc15" }}>
                      SLOT 02
                    </span>
                    {slotTwoClue && (
                      <button
                        type="button"
                        onClick={() => toggleLinkSelection(slotTwoClue.id)}
                        style={{ background: "none", border: "none", color: "#fde047", cursor: "pointer", padding: 0 }}
                        title="Remove from Slot 02"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: "0.82rem", fontWeight: 600, marginTop: 3, color: slotTwoClue ? "#fef08a" : "var(--text-secondary)" }}>
                    {slotTwoClue ? slotTwoClue.title : "Pick second clue..."}
                  </div>
                </div>
              </div>
            </div>

            {notebookClues.length === 0 ? (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: "0.8rem 0 0" }}>
                No evidence collected yet. Click any room on the floor plan—every clue stays permanently in your notebook.
              </p>
            ) : (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginTop: "0.8rem" }}>
                  {notebookClues.map((clue) => {
                    const selectedIdx = selectedLinkIds.indexOf(clue.id);
                    const isPicked = selectedIdx !== -1;
                    const isOpen = openClueId === clue.id;

                    return (
                      <div
                        key={clue.id}
                        className={`evidence-card ${isPicked ? "evidence-card--selected" : ""}`}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => handleToggleOpenClue(clue.id)}
                            style={{
                              background: "none",
                              border: "none",
                              color: isPicked ? "#fef08a" : "var(--text-primary)",
                              fontWeight: 700,
                              fontSize: "0.88rem",
                              cursor: "pointer",
                              padding: 0,
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              textAlign: "left",
                            }}
                          >
                            <span>{clue.title}</span>
                            {isOpen ? <ChevronUp size={15} color="#facc15" /> : <ChevronDown size={15} color="#9ca3af" />}
                          </button>

                          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                            {isPicked && (
                              <span
                                className="font-mono"
                                style={{
                                  fontSize: "0.7rem",
                                  padding: "0.15rem 0.45rem",
                                  borderRadius: 999,
                                  background: "#facc15",
                                  color: "#111318",
                                  fontWeight: 800,
                                }}
                              >
                                SLOT 0{selectedIdx + 1}
                              </span>
                            )}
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

                        {isOpen && (
                          <div
                            style={{
                              marginTop: "0.55rem",
                              padding: "0.65rem",
                              borderRadius: 8,
                              background: "rgba(11, 13, 18, 0.7)",
                              border: "1px solid rgba(250, 204, 21, 0.25)",
                              fontSize: "0.8rem",
                            }}
                          >
                            <div style={{ color: "#fde047", marginBottom: 4 }}>
                              <strong>Timestamp Hint:</strong> {clue.timestampHint} • <strong>Location:</strong> {clue.roomId}
                            </div>
                            <label style={{ display: "block", color: "var(--text-secondary)", marginBottom: 4 }}>
                              Your Personal Case Note:
                            </label>
                            <input
                              className="input-field"
                              style={{ fontSize: "0.8rem", padding: "0.4rem 0.6rem" }}
                              placeholder="Write a quick note about this clue..."
                              value={customNotes[clue.id] ?? ""}
                              onChange={(e) =>
                                setCustomNotes((prev) => ({ ...prev, [clue.id]: e.target.value }))
                              }
                            />
                          </div>
                        )}

                        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.45rem", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className={`btn ${isPicked ? "btn-amber" : "btn-ghost"}`}
                            style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                            onClick={() => toggleLinkSelection(clue.id)}
                          >
                            <Link2 size={13} />
                            {isPicked ? `Selected (Slot 0${selectedIdx + 1})` : "Select for Link"}
                          </button>

                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                            onClick={() => handleToggleOpenClue(clue.id)}
                          >
                            {isOpen ? "Close Note" : "Open Note"}
                          </button>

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
                    );
                  })}
                </div>

                {/* LINK EVIDENCE SUBMIT BAR */}
                <div
                  style={{
                    marginTop: "0.85rem",
                    paddingTop: "0.75rem",
                    borderTop: "1px solid var(--border-subtle)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.6rem",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: "0.78rem", color: "#fde047" }}>
                    Slots Filled: <strong>{selectedLinkIds.length} / 2</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-amber"
                    style={{ padding: "0.45rem 0.85rem", fontSize: "0.8rem" }}
                    disabled={selectedLinkIds.length !== 2 || match.me.linkTriesRemaining <= 0}
                    onClick={() => {
                      const [clueAId, clueBId] = selectedLinkIds;
                      setSelectedLinkIds([]);
                      runAction("link", { clueAId, clueBId });
                    }}
                  >
                    <Link2 size={14} /> Link Evidence ({match.me.linkTriesRemaining} Tries Left)
                  </button>
                </div>
              </>
            )}

            {/* UNLOCKED DEDUCTION INSIGHTS FROM VALID LINKS */}
            {match.me.unlockedInsights.length > 0 && (
              <div style={{ marginTop: "0.85rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {match.me.unlockedInsights.map((ins, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "0.65rem 0.8rem",
                      borderRadius: 8,
                      background: "rgba(16, 185, 129, 0.12)",
                      border: "1px solid rgba(16, 185, 129, 0.4)",
                      fontSize: "0.8rem",
                      color: "#a7f3d0",
                    }}
                  >
                    {ins}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SLAM CONTRADICTION PANEL */}
          {notebookClues.length > 0 && match.phase !== "REVEAL" && (
            <div className="dossier-panel" style={{ padding: "1.2rem" }}>
              <strong className="font-display" style={{ color: "#fca5a5" }}>
                SLAM A CONTRADICTION
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginTop: "0.7rem" }}>
                <div className="grid-2">
                  <select
                    className="input-field"
                    value={targetUserId}
                    onChange={(e) => {
                      noirAudio.playSfx("click");
                      setTargetUserId(e.target.value);
                    }}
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
                    onChange={(e) => {
                      noirAudio.playSfx("click");
                      setTargetSlot(e.target.value as "9:15" | "9:30" | "9:45");
                    }}
                  >
                    <option value="9:15">9:15 Alibi</option>
                    <option value="9:30">9:30 Alibi</option>
                    <option value="9:45">9:45 Alibi</option>
                  </select>
                </div>

                <select
                  className="input-field"
                  value={selectedClueId}
                  onChange={(e) => {
                    noirAudio.playSfx("click");
                    setSelectedClueId(e.target.value);
                  }}
                >
                  <option value="">Select Proof Clue Card...</option>
                  {notebookClues.map((c) => (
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
                  onChange={(e) => {
                    noirAudio.playSfx("click");
                    setAccuseUserId(e.target.value);
                  }}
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
                  onChange={(e) => {
                    noirAudio.playSfx("click");
                    setAccuseMethodId(e.target.value);
                  }}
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
                  onChange={(e) => {
                    noirAudio.playSfx("click");
                    setAccuseClueId(e.target.value);
                  }}
                >
                  <option value="">3. WHICH CLUE proves it?</option>
                  {notebookClues.map((c) => (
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
