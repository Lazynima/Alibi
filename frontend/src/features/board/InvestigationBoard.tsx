import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  FastForward,
  FileSearch,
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
  UserCheck,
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

type BoardTab = "ALL" | "CLUES" | "ALIBIS" | "WITNESS_TWIST";

interface BoardNodeItem {
  nodeId: string;
  category: "CLUES" | "ALIBIS" | "WITNESS_TWIST";
  badgeLabel: string;
  badgeVariant: "amber" | "emerald" | "crimson";
  title: string;
  subtitle: string;
  body: string;
  clue?: ClueCard;
}

const OBJECTION_PRESETS = [
  "Physical evidence places you at the scene during this exact time!",
  "Eyewitness testimony contradicts where you claimed to be!",
  "The forensic toxin timing proves you had access during this window!",
];

export const InvestigationBoard: React.FC<Props> = ({
  match,
  accessToken,
  latestContradiction,
  onStateUpdated,
  onLeaveToLobby,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [activeTab, setActiveTab] = useState<BoardTab>("ALL");
  const [notebookClues, setNotebookClues] = useState<ClueCard[]>(match.clues);
  const [searchedRoomIds, setSearchedRoomIds] = useState<string[]>(() =>
    Array.from(new Set(match.clues.filter((c) => c.isFoundByMe).map((c) => c.roomId)))
  );
  const [openNodeId, setOpenNodeId] = useState<string | null>(null);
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

    setSearchedRoomIds((prev) => {
      const next = new Set(prev);
      for (const c of match.clues) {
        if (c.isFoundByMe) next.add(c.roomId);
      }
      return Array.from(next);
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
      if (linkRes.suggestedTargetUserId) setTargetUserId(linkRes.suggestedTargetUserId);
      if (linkRes.suggestedTimeSlot) setTargetSlot(linkRes.suggestedTimeSlot);
      if (linkRes.suggestedClueId) setSelectedClueId(linkRes.suggestedClueId);
    }
  }, [match.latestLinkResult, seenLinkId]);

  const mePlayer = match.players.find((p) => p.userId === match.me.userId)!;
  const activeContradiction = latestContradiction ?? match.latestContradiction ?? null;
  const targetPlayer = match.players.find((p) => p.userId === targetUserId) ?? null;

  const allBoardItems = useMemo<BoardNodeItem[]>(() => {
    const items: BoardNodeItem[] = [];

    for (const clue of notebookClues) {
      items.push({
        nodeId: `clue:${clue.id}`,
        category: "CLUES",
        badgeLabel: clue.forensicTag,
        badgeVariant: "amber",
        title: clue.title,
        subtitle: `Scene Clue • ${clue.timestampHint} • ${clue.roomId}`,
        body: clue.summary,
        clue,
      });
    }

    if (mePlayer.character.witnessSnippet) {
      items.push({
        nodeId: "witness:self",
        category: "WITNESS_TWIST",
        badgeLabel: "EYEWITNESS",
        badgeVariant: "emerald",
        title: `${mePlayer.character.name}'s Eyewitness Memory`,
        subtitle: "Private Sighting • Cross-check against suspect alibis",
        body: mePlayer.character.witnessSnippet,
      });
    }

    if (match.story.midpointTwist) {
      items.push({
        nodeId: "twist:midpoint",
        category: "WITNESS_TWIST",
        badgeLabel: `TWIST [${match.story.midpointTwist.crucialTimeSlot}]`,
        badgeVariant: "crimson",
        title: match.story.midpointTwist.headline,
        subtitle: `Mid-Game Forensic Update • Crucial Slot: ${match.story.midpointTwist.crucialTimeSlot}`,
        body: match.story.midpointTwist.detail,
      });
    }

    for (const p of match.players) {
      for (const slot of match.story.timeSlots) {
        items.push({
          nodeId: `alibi:${p.userId}:${slot}`,
          category: "ALIBIS",
          badgeLabel: `${slot} ALIBI`,
          badgeVariant: p.userId === match.me.userId ? "emerald" : "amber",
          title: `${p.character.name} (${p.displayName}) — [${slot}]`,
          subtitle: `${p.character.roleTitle} • Claimed Timeline Statement`,
          body: p.character.alibiTimeline[slot],
        });
      }
    }

    return items;
  }, [notebookClues, mePlayer, match.story.midpointTwist, match.players, match.story.timeSlots, match.me.userId]);

  const filteredItems = useMemo(() => {
    if (activeTab === "ALL") return allBoardItems;
    return allBoardItems.filter((item) => item.category === activeTab);
  }, [allBoardItems, activeTab]);

  const slotOneItem = allBoardItems.find((i) => i.nodeId === selectedLinkIds[0]) ?? null;
  const slotTwoItem = allBoardItems.find((i) => i.nodeId === selectedLinkIds[1]) ?? null;

  function handleToggleOpenNode(nodeId: string) {
    noirAudio.playSfx("click");
    setOpenNodeId((prev) => (prev === nodeId ? null : nodeId));
  }

  function toggleLinkSelection(nodeId: string) {
    noirAudio.playSfx("click");
    setSelectedLinkIds((prev) => {
      if (prev.includes(nodeId)) return prev.filter((id) => id !== nodeId);
      if (prev.length >= 2) return [prev[1]!, nodeId];
      return [...prev, nodeId];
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
      if (path === "investigate") {
        noirAudio.playSfx("clue");
        const roomId = (body as { roomId?: string } | undefined)?.roomId;
        if (roomId) {
          setSearchedRoomIds((prev) => (prev.includes(roomId) ? prev : [...prev, roomId]));
        }
      } else if (path === "share-clue") noirAudio.playSfx("share");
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
      {/* IN-CHARACTER DETECTIVE INNER MONOLOGUE MODAL FOR FAILED LINK */}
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
              border: "1px solid rgba(250, 204, 21, 0.45)",
              background: "#141218",
              borderRadius: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", color: "#fde047" }}>
              <XCircle size={23} />
              <h3 className="font-display" style={{ margin: 0, fontSize: "1.25rem" }}>
                {mePlayer.character.name}&apos;s Thought...
              </h3>
            </div>
            <p
              style={{
                margin: "0.85rem 0",
                fontSize: "0.95rem",
                fontStyle: "italic",
                color: "var(--text-primary)",
                lineHeight: 1.55,
              }}
            >
              &ldquo;{match.latestLinkResult.insight}&rdquo;
            </p>
            <div className="badge badge-crimson" style={{ marginBottom: "1rem" }}>
              LINK ATTEMPTS LEFT: {match.me.linkTriesRemaining} / 2
            </div>
            <button
              type="button"
              className="btn btn-amber"
              style={{ width: "100%" }}
              onClick={() => {
                noirAudio.playSfx("click");
                setShowWrongLinkModal(false);
              }}
            >
              Keep Investigating
            </button>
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
              OBJECTION! {activeContradiction.challengerName.toUpperCase()} CHALLENGED{" "}
              {activeContradiction.targetCharacterName.toUpperCase()}!
            </strong>
          </div>
          <p style={{ margin: "0.4rem 0 0", fontSize: "0.92rem", color: "#fee2e2" }}>
            Claimed <span className="font-mono">[{activeContradiction.timeSlot}]</span> alibi was confronted with{" "}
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
            <AlertTriangle size={18} /> {match.story.midpointTwist.headline} (Added to Deduction Board!)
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

          {/* INTERACTIVE 2D CRIME SCENE FLOOR PLAN WITH SEARCHED ROOM HIGHLIGHT */}
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: 6 }}>
              <strong className="font-display" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <MapPin size={16} color="#fbbf24" /> CRIME SCENE FLOOR PLAN
              </strong>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Searched rooms glow green ({searchedRoomIds.length} / {match.story.rooms.length} checked)
              </span>
            </div>

            <div className="floorplan-canvas">
              {match.story.rooms.map((room) => {
                const isSearched = searchedRoomIds.includes(room.id);
                return (
                  <button
                    key={room.id}
                    type="button"
                    className="room-node"
                    style={{
                      left: `${room.x}%`,
                      top: `${room.y}%`,
                      border: isSearched
                        ? "2px solid #10b981"
                        : "1px solid rgba(250, 204, 21, 0.35)",
                      boxShadow: isSearched
                        ? "0 0 16px rgba(16, 185, 129, 0.38)"
                        : undefined,
                      background: isSearched
                        ? "rgba(6, 78, 59, 0.45)"
                        : undefined,
                    }}
                    disabled={match.me.investigationPoints <= 0 || match.phase === "REVEAL"}
                    onClick={() => runAction("investigate", { roomId: room.id })}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                      <strong style={{ fontSize: "0.8rem", color: isSearched ? "#6ee7b7" : "#fbbf24" }}>
                        {room.name}
                      </strong>
                      {isSearched ? (
                        <CheckCircle2 size={13} color="#34d399" />
                      ) : (
                        <Search size={12} color="#9ca3af" />
                      )}
                    </div>
                    <div style={{ fontSize: "0.7rem", color: isSearched ? "#a7f3d0" : "var(--text-secondary)", marginTop: 2 }}>
                      {isSearched ? "SEARCHED • EVIDENCE LOGGED" : room.subtitle}
                    </div>
                  </button>
                );
              })}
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

        {/* RIGHT COLUMN: DETECTIVE DEDUCTION BOARD, CROSS-EXAMINATION & CHAT */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div className="dossier-panel" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <strong className="font-display" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <NotebookPen size={16} color="#facc15" /> DETECTIVE DEDUCTION BOARD ({allBoardItems.length})
              </strong>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span className="badge badge-amber">LINK TRIES: {match.me.linkTriesRemaining}/2</span>
                {match.me.canTamperClue && (
                  <span className="badge badge-crimson">1 CULPRIT TAMPER READY</span>
                )}
              </div>
            </div>

            <p style={{ margin: "0.45rem 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              Pick any 2 items across <strong>Scene Clues</strong>, <strong>Suspect Alibis</strong>, your{" "}
              <strong>Witness Memory</strong>, or the <strong>Mid-Game Twist</strong> to test if they connect.
            </p>

            {/* 2 VISUAL EVIDENCE CHOOSING SLOTS */}
            <div style={{ marginTop: "0.75rem" }}>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <div className={`link-slot-box ${slotOneItem ? "link-slot-box--filled" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="font-mono" style={{ fontSize: "0.72rem", color: "#facc15" }}>
                      NODE 01
                    </span>
                    {slotOneItem && (
                      <button
                        type="button"
                        onClick={() => toggleLinkSelection(slotOneItem.nodeId)}
                        style={{ background: "none", border: "none", color: "#fde047", cursor: "pointer", padding: 0 }}
                        title="Clear Node 01"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: "0.82rem", fontWeight: 600, marginTop: 3, color: slotOneItem ? "#fef08a" : "var(--text-secondary)" }}>
                    {slotOneItem ? slotOneItem.title : "Select any clue, alibi, witness or twist..."}
                  </div>
                </div>

                <div className={`link-slot-box ${slotTwoItem ? "link-slot-box--filled" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="font-mono" style={{ fontSize: "0.72rem", color: "#facc15" }}>
                      NODE 02
                    </span>
                    {slotTwoItem && (
                      <button
                        type="button"
                        onClick={() => toggleLinkSelection(slotTwoItem.nodeId)}
                        style={{ background: "none", border: "none", color: "#fde047", cursor: "pointer", padding: 0 }}
                        title="Clear Node 02"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: "0.82rem", fontWeight: 600, marginTop: 3, color: slotTwoItem ? "#fef08a" : "var(--text-secondary)" }}>
                    {slotTwoItem ? slotTwoItem.title : "Select second item to test connection..."}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: "0.65rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.6rem",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: "0.78rem", color: "#fde047" }}>
                  Selected: <strong>{selectedLinkIds.length} / 2</strong>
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
                  <Link2 size={14} /> Connect &amp; Deduce ({match.me.linkTriesRemaining} Tries Left)
                </button>
              </div>
            </div>

            {/* UNLOCKED DEDUCTION INSIGHTS */}
            {match.me.unlockedInsights.length > 0 && (
              <div style={{ marginTop: "0.8rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {match.me.unlockedInsights.map((ins, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "0.65rem 0.8rem",
                      borderRadius: 8,
                      background: "rgba(16, 185, 129, 0.13)",
                      border: "1px solid rgba(16, 185, 129, 0.45)",
                      fontSize: "0.8rem",
                      color: "#a7f3d0",
                    }}
                  >
                    {ins}
                  </div>
                ))}
              </div>
            )}

            {/* CATEGORY FILTER TABS */}
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginTop: "0.85rem" }}>
              {(
                [
                  { id: "ALL", label: `All Board (${allBoardItems.length})` },
                  { id: "CLUES", label: `Scene Clues (${notebookClues.length})` },
                  { id: "ALIBIS", label: `Suspect Alibis (${match.players.length * 3})` },
                  { id: "WITNESS_TWIST", label: "Witness & Twist" },
                ] as Array<{ id: BoardTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`btn ${activeTab === tab.id ? "btn-amber" : "btn-ghost"}`}
                  style={{ padding: "0.35rem 0.65rem", fontSize: "0.76rem" }}
                  onClick={() => {
                    noirAudio.playSfx("click");
                    setActiveTab(tab.id);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* BOARD CARDS LIST */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
                marginTop: "0.75rem",
                maxHeight: 420,
                overflowY: "auto",
                paddingRight: 2,
              }}
            >
              {filteredItems.map((item) => {
                const selectedIdx = selectedLinkIds.indexOf(item.nodeId);
                const isPicked = selectedIdx !== -1;
                const isOpen = openNodeId === item.nodeId;
                const clue = item.clue;

                return (
                  <div
                    key={item.nodeId}
                    className={`evidence-card ${isPicked ? "evidence-card--selected" : ""}`}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleToggleOpenNode(item.nodeId)}
                        style={{
                          background: "none",
                          border: "none",
                          color: isPicked ? "#fef08a" : "var(--text-primary)",
                          fontWeight: 700,
                          fontSize: "0.86rem",
                          cursor: "pointer",
                          padding: 0,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          textAlign: "left",
                        }}
                      >
                        {item.category === "ALIBIS" ? (
                          <Clock size={14} color="#38bdf8" />
                        ) : item.category === "WITNESS_TWIST" ? (
                          <UserCheck size={14} color="#34d399" />
                        ) : (
                          <FileSearch size={14} color="#facc15" />
                        )}
                        <span>{item.title}</span>
                        {isOpen ? <ChevronUp size={15} color="#facc15" /> : <ChevronDown size={15} color="#9ca3af" />}
                      </button>

                      <div style={{ display: "flex", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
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
                            NODE 0{selectedIdx + 1}
                          </span>
                        )}
                        <span className={`badge badge-${item.badgeVariant}`}>{item.badgeLabel}</span>
                        {clue && (
                          <span className={`badge ${clue.isShared ? "badge-emerald" : "badge-crimson"}`}>
                            {clue.isShared ? <Eye size={11} /> : <EyeOff size={11} />}
                            {clue.isShared ? "SHARED" : "PRIVATE"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: 3 }}>
                      {item.subtitle}
                    </div>

                    <p style={{ margin: "0.4rem 0", fontSize: "0.82rem", color: "var(--text-primary)" }}>
                      {item.body}
                    </p>

                    {isOpen && (
                      <div
                        style={{
                          marginTop: "0.5rem",
                          padding: "0.6rem",
                          borderRadius: 8,
                          background: "rgba(11, 13, 18, 0.72)",
                          border: "1px solid rgba(250, 204, 21, 0.25)",
                          fontSize: "0.8rem",
                        }}
                      >
                        <label style={{ display: "block", color: "#fde047", marginBottom: 4 }}>
                          Detective Margin Note:
                        </label>
                        <input
                          className="input-field"
                          style={{ fontSize: "0.8rem", padding: "0.4rem 0.6rem" }}
                          placeholder="Jot down your suspicion or timeline check..."
                          value={customNotes[item.nodeId] ?? ""}
                          onChange={(e) =>
                            setCustomNotes((prev) => ({ ...prev, [item.nodeId]: e.target.value }))
                          }
                        />
                      </div>
                    )}

                    <div style={{ display: "flex", gap: "0.45rem", marginTop: "0.45rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className={`btn ${isPicked ? "btn-amber" : "btn-ghost"}`}
                        style={{ padding: "0.32rem 0.65rem", fontSize: "0.76rem" }}
                        onClick={() => toggleLinkSelection(item.nodeId)}
                      >
                        <Link2 size={13} />
                        {isPicked ? `Selected (Node 0${selectedIdx + 1})` : "Select to Link"}
                      </button>

                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "0.32rem 0.65rem", fontSize: "0.76rem" }}
                        onClick={() => handleToggleOpenNode(item.nodeId)}
                      >
                        {isOpen ? "Close Note" : "Add Note"}
                      </button>

                      {clue && !clue.isShared && clue.isFoundByMe && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "0.32rem 0.65rem", fontSize: "0.76rem" }}
                          onClick={() => runAction("share-clue", { clueId: clue.id })}
                        >
                          <Share2 size={13} /> Share to All
                        </button>
                      )}

                      {clue && match.me.canTamperClue && (
                        <button
                          type="button"
                          className="btn btn-crimson"
                          style={{ padding: "0.32rem 0.65rem", fontSize: "0.76rem" }}
                          onClick={() => runAction("tamper", { clueId: clue.id })}
                        >
                          <Sparkles size={13} /> Forge / Smudge
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* INTERACTIVE CROSS-EXAMINATION / CHALLENGE ALIBI PANEL */}
          {notebookClues.length > 0 && match.phase !== "REVEAL" && (
            <div className="dossier-panel" style={{ padding: "1.2rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                <strong className="font-display" style={{ color: "#fca5a5", display: "flex", alignItems: "center", gap: 6 }}>
                  <Flame size={16} color="#f87171" /> CROSS-EXAMINE &amp; EXPOSE ALIBI LIE
                </strong>
                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                  Broadcasts proof to all players
                </span>
              </div>
              <p style={{ margin: "0.35rem 0 0.7rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                Caught a suspect lying about where they were? Pick the suspect, the time slot, and the clue that exposes them to alert the entire table.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                <div className="grid-2">
                  <select
                    className="input-field"
                    value={targetUserId}
                    onChange={(e) => {
                      noirAudio.playSfx("click");
                      setTargetUserId(e.target.value);
                    }}
                  >
                    <option value="">1. Pick Suspect to Challenge...</option>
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
                    <option value="9:15">2. Time Slot: 9:15</option>
                    <option value="9:30">2. Time Slot: 9:30</option>
                    <option value="9:45">2. Time Slot: 9:45</option>
                  </select>
                </div>

                {/* LIVE PREVIEW OF SUSPECT'S CLAIMED ALIBI */}
                {targetPlayer && (
                  <div
                    style={{
                      padding: "0.6rem 0.75rem",
                      borderRadius: 8,
                      background: "rgba(239, 68, 68, 0.09)",
                      border: "1px dashed rgba(248, 113, 113, 0.45)",
                      fontSize: "0.8rem",
                      color: "#fecaca",
                    }}
                  >
                    <strong>{targetPlayer.character.name}&apos;s [{targetSlot}] Claim:</strong>{" "}
                    &ldquo;{targetPlayer.character.alibiTimeline[targetSlot]}&rdquo;
                  </div>
                )}

                <select
                  className="input-field"
                  value={selectedClueId}
                  onChange={(e) => {
                    noirAudio.playSfx("click");
                    setSelectedClueId(e.target.value);
                  }}
                >
                  <option value="">3. Pick Evidence That Disproves It...</option>
                  {notebookClues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.timestampHint})
                    </option>
                  ))}
                </select>

                {/* 1-CLICK OBJECTION PRESETS */}
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {OBJECTION_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: "0.28rem 0.55rem", fontSize: "0.72rem" }}
                      onClick={() => {
                        noirAudio.playSfx("click");
                        setContradictionNote(preset);
                      }}
                    >
                      + {preset.slice(0, 34)}...
                    </button>
                  ))}
                </div>

                <input
                  className="input-field"
                  placeholder="Or write your own accusation point..."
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
                  <Flame size={15} /> PRESENT PROOF &amp; EXPOSE LIE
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
                EXPOSED ALIBI LIES ({match.contradictions.length})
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
                      <strong>{c.challengerName}</strong> exposed{" "}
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
