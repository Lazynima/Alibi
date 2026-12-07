# ALIBI — Multiplayer Detective & Deception Deduction Game

**ALIBI** is a real-time multiplayer mystery and social-deduction party game (3–6 players) inspired by *Clue*, *Agatha Christie*, and *Ace Attorney*. Built with a clean, modular full-stack TypeScript architecture, strict asymmetric field-level security, atomic state transitions, and zero paid AI APIs.

## Core Features

- **Real Deductive Mystery Gameplay:**
  - **The Petty Secret Rule:** One player is secretly the **Culprit**, while every innocent player also carries a harmless petty secret—creating authentic red herrings without punishing nervous players arbitrarily.
  - **Limited Investigation Points:** Each player gets **2 Investigation Points** per match to search a 5-room interactive crime-scene floor plan, forcing players to share findings, compare timelines (`9:15`, `9:30`, `9:45`), and cross-examine alibis.
  - **The "CONTRADICTION!" Slam:** Any player can challenge a suspect's claimed alibi by slamming a collected Clue Card onto the shared Evidence Board, triggering a dramatic table-wide alert and hot-seat timer.
  - **Midpoint Forensic Twist:** Halfway through interrogation, the server unlocks a late forensic report (e.g., delayed poison onset or tampered security logs) that flips timelines upside down.
  - **3-Part Final Case Theory:** Players lock in **WHO** did it, **HOW** they did it, and **WHICH CLUE** breaks their alibi before the cinematic Case Solved reveal.
- **Multiple Crafted Story Packs:**
  - *The Locked Dressing Room* (Gothic Opera House Poisoning)
  - *Express Car #4* (Overnight Luxury Train Diamond Heist)
  - *Blackout at Sector 9* (Orbital Research Station Sabotage)
- **Production-Grade Engineering:**
  - **Asymmetric Information Security:** Backend serializers strip secret culprit identity, unsearched room clues, and other players' private petty secrets at the API/Socket boundary—even inspecting network traffic in DevTools will never leak hidden state.
  - **Atomic Concurrency Guards:** Room joins, investigation clicks (max 2 per player), single-use culprit clue tampering, and accusation locks are enforced atomically with optimistic/transactional locks.
  - **Full Auth + Quick-Join Guest Sessions:** Argon2id password hashing, 15-minute JWT access tokens, rotating 7-day refresh token families with replay revocation, plus 1-click guest tokens so friends on Discord can jump in immediately.
  - **Discord Activity Ready:** Structured with clean viewport framing and session initialization ready for `@discord/embedded-app-sdk`.

---

## Architecture Overview

```text
alibi-mystery-game/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # PostgreSQL relational schema (users, refresh_tokens, rooms, matches, clues)
│   │   └── seed.ts                # Story packs & synthetic test fixtures
│   ├── src/
│   │   ├── config/                # Env validation & security constants
│   │   ├── data/                  # Crafted mystery story packs (Opera House, Express Car #4, Sector 9)
│   │   ├── middleware/            # Auth guards, CSRF/Origin validation, rate limiting
│   │   ├── modules/
│   │   │   ├── auth/              # Argon2id, JWT access + rotating refresh token families
│   │   │   ├── rooms/             # 6-char invite codes, lobby state, ready checks
│   │   │   └── game/              # Deterministic engine, asymmetric serializer, contradiction slam, scoring
│   │   ├── realtime/              # Socket.IO server with room-scoped asymmetric broadcasts
│   │   ├── app.ts                 # Express app factory
│   │   └── index.ts               # HTTP + Socket.IO entrypoint
│   └── tests/                     # Vitest suite (auth, replay revocation, asymmetric leaks, concurrency)
├── frontend/
│   ├── src/
│   │   ├── components/            # Noir Casefile UI primitives (DossierCard, ContradictionBanner, Timer)
│   │   ├── features/
│   │   │   ├── auth/              # Login, Signup & 1-Click Discord/Guest Quick-Join
│   │   │   ├── lobby/             # Case Pack Selector, Invite Code Copy, Player Dossier Slots
│   │   │   └── board/             # Interactive 5-Room Floor Plan, Clue Notebook, Timeline Grid, Reveal Modal
│   │   ├── lib/                   # Typed API client, Socket client, Sound/Visual FX helpers
│   │   └── styles/                # Noir Casefile CSS design tokens & animations
├── docker-compose.yml             # One-command PostgreSQL + Backend + Frontend stack
└── .github/workflows/ci.yml       # Automated typecheck + test pipeline
```

---

## Quick Start (Local Development)

### 1. Start PostgreSQL
```bash
docker compose up -d postgres
```

### 2. Setup & Run Backend
```bash
cd backend
cp .env.example .env
npm install
npm run db:generate
npm run db:push
npm run dev
```

### 3. Setup & Run Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173** in two or three browser tabs (or share your local tunnel URL in Discord) to play a full match!

---

## Running Tests

```bash
cd backend
npm test
```

Includes automated verification for:
- Argon2id hashing & case-insensitive unique email registration
- Refresh token rotation & full token-family revocation on replay
- **Asymmetric security leak tests** (proving innocent players cannot see culprit identity or unsearched room clues)
- **Concurrency tests** (proving a player cannot exceed 2 investigation clicks under parallel requests)
- Deterministic final case theory scoring
