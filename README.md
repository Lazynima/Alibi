# 🕵️ ALIBI — Multiplayer Detective & Deception Deduction Game

A real-time multiplayer mystery and social-deduction game (3–6 players) inspired by Clue, Agatha Christie, and Ace Attorney. Search crime-scene rooms, compare suspect alibis across time slots, catch contradictions before a mid-game twist flips the case, and lock in your final accusation.

🌐 **Play Live:** [https://alibi.open-play-alibi.workers.dev](https://alibi.open-play-alibi.workers.dev)

---

## ✨ Features & Engineering Highlights

* **🎭 The Petty Secret Rule** - One player is secretly the Culprit, while innocent players hold harmless petty secrets that create natural red herrings.
* **🔍 Limited Investigation Points** - Each player gets 2 Investigation Points per match to search crime-scene rooms, compare timelines, and cross-examine alibis.
* **🚨 Contradiction Challenges** - Present evidence against a suspect's claimed alibi to trigger a table-wide alert.
* **🌀 Midpoint Forensic Twist** - A mid-match forensic update shifts the timeline before final accusations lock in.
* **🎬 Story Packs** - Includes *The Locked Dressing Room*, *Express Car #4*, and *Blackout at Sector 9*.
* **🔒 Server-Side State & Concurrency Protection** - Sensitive match state is filtered server-side before reaching clients, and key actions (room joins, searches, tampering, accusations) are guarded against race conditions.
* **🔐 Guest & Account Auth** - Supports instant guest sessions as well as account registration and sign-in.

---

## 🛠️ Tech Stack

### Frontend
* **Framework:** React + TypeScript
* **Build Tool:** Vite
* **Real-Time Client:** Socket.IO Client
* **UI & Audio:** Lucide React & Web Audio API

### Backend
* **Runtime:** Node.js + TypeScript
* **Framework:** Express
* **Real-Time Engine:** Socket.IO
* **Database & ORM:** PostgreSQL + Prisma

---

## 🚀 Quick Start (Local Development)

### Step 1: Start PostgreSQL
docker compose up -d postgres

### Step 2: Run the Backend
cd backend
cp .env.example .env
npm install
npm run db:generate
npm run db:push
npm run dev

### Step 3: Run the Frontend
cd frontend
cp .env.example .env
npm install
npm run dev

Open http://localhost:5173 in multiple browser tabs to test locally, or play directly at https://alibi.open-play-alibi.workers.dev.

---

## 📄 Copyright

Copyright (c) 2026 Mohamed Amine Najem. All rights reserved.
