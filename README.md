# CodeSync – Online Code Collaboration and Execution Platform

**Tagline:** *"Code Together. Build Together."*

CodeSync is a full-stack MERN (MongoDB, Express.js, React, Node.js) web application built for real-time collaborative software development, room-based team programming, live chat, and multi-language sandboxed code execution.

---

## 1. Project Introduction

CodeSync enables developers, students, and engineering teams to create shared coding rooms, invite collaborators using unique Room IDs, edit source code simultaneously in a browser-based Monaco IDE, communicate via persistent room chat, and compile/execute programs across **C, C++, Java, Python, and JavaScript** without local compiler setup.

---

## 2. Problem Statement

Remote pair programming, technical interviews, and academic coding labs often struggle with:
- Screen-sharing latency and inability for multiple participants to edit simultaneously.
- Environment mismatches across different operating systems and local compiler versions.
- Fragmented workflows across separate editors, chat tools, and terminal windows.
- Lack of persistent room-based project storage and structured access control.

CodeSync solves these challenges by unifying real-time CRDT synchronization, Monaco IDE editing, team communication, and external sandboxed code execution into a single platform.

---

## 3. Project Objectives

- Build a complete, production-structured MERN Stack application with RESTful APIs and WebSockets.
- Provide secure JWT + `bcryptjs` authentication with persistent sessions and protected routes.
- Enable conflict-free simultaneous multi-user editing using **Yjs** CRDTs, `y-monaco`, and **Socket.IO**.
- Support secure multi-language code execution (**C, C++, Java, Python, JavaScript**) with standard input, compilation errors, runtime errors, and timeout handling via external execution sandboxes.
- Persist users, rooms, saved projects, and room chat history in **MongoDB** via Mongoose ODM.

---

## 4. Features

- **Modern SaaS Landing Page:** Hero preview, 6 feature cards, 5-step workflow, About section, and interactive footer dialogs.
- **Authentication Module:** Registration with email/username uniqueness and password strength meter, Login with email or username, password visibility toggles, JWT + `httpOnly` cookie sessions, and protected routes.
- **Personalized Dashboard:** Live statistics (Created Rooms, Joined Rooms, Saved Projects, Recent Activities), quick room creation/joining, recent rooms, saved projects, and activity feed.
- **Room Management & Lobby:** Unique Room ID generator (`CS-XXXXXX`), Room Lobby with live online status, copyable Room ID & Invite link, host controls, Room Settings modal, participant management, and **START CODING** entry point.
- **Collaborative Monaco IDE:** Syntax highlighting, auto-completion, formatting, language switching (C, C++, Java, Python, JavaScript), file name display, reset to starter template, fullscreen mode, and distinct colored remote cursors.
- **Multi-Language Execution Terminal:** Custom `stdin`, real-time execution status badges, `stdout`/`stderr`/compiler output tabs, copy output, clear output, and rate-limited backend proxy.
- **Real-Time Room Chat:** Instant Socket.IO messaging with avatars, timestamps, auto-scroll, and MongoDB message history.
- **User Profile & Settings:** View created/joined rooms and saved projects, edit profile/bio, change default language, and update password.

---

## 5. MERN Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Monaco Editor |
| **Real-Time** | Socket.IO, Yjs (`Y.Doc`), `y-monaco`, `y-protocols` (Awareness) |
| **Backend** | Node.js, Express.js, Zod validation, Helmet, CORS, `express-rate-limit` |
| **Database** | Supabase (PostgreSQL) via `@supabase/supabase-js` |
| **Security** | JWT (`jsonwebtoken`), `bcryptjs`, `httpOnly` cookies |
| **Execution** | Piston API (configurable `PISTON_API_URL`) with Wandbox / Judge0 CE sandbox fallback |

---

## 6. System Architecture

```
+-----------------------+       HTTP/REST (Axios + JWT)       +------------------------+
|  React + Vite Client  | <---------------------------------> |  Express.js REST API   |
|  - Monaco Editor      |                                     |  - Auth & Room Guards  |
|  - Yjs + y-monaco     |       WebSockets (Socket.IO)        |  - Yjs Sync Relay      |
|  - Terminal & Chat    | <---------------------------------> |  - Execution Proxy     |
+-----------------------+                                     +-----------+------------+
                                                                          |
                                           +------------------------------+------------------------------+
                                           |                                                             |
                                           v                                                             v
                              +-------------------------+                                  +---------------------------+
                              |  Supabase PostgreSQL    |                                  | External Execution API    |
                              |   - public.users        |                                  | - Piston / Wandbox /      |
                              |   - public.rooms        |                                  |   Judge0 CE Sandboxes     |
                              |   - public.room_        |                                  +---------------------------+
                              |     participants        |
                              |   - public.projects     |
                              |   - public.messages     |
                              +-------------------------+
```

---

## 7. Database Design

### `User`
- `fullName`, `username` (unique, indexed), `email` (unique, indexed), `passwordHash`, `avatar`, `bio`, `preferredLanguage`, `createdAt`, `updatedAt`

### `Room`
- `roomId` (unique uppercase code `CS-XXXXXX`), `roomName`, `host` (ObjectId ref `User`), `language`, `participants` (`[{ user, role, joinedAt }]`), `currentCode`, `status`, `lastActivityAt`, `createdAt`, `updatedAt`

### `Project`
- `projectName`, `owner` (ObjectId ref `User`), `room` (ObjectId ref `Room`), `roomIdCode`, `language`, `sourceCode`, `createdAt`, `updatedAt`

### `Message`
- `room` (ObjectId ref `Room`), `sender` (ObjectId ref `User`), `message`, `timestamp`

---

## 8. API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new user account
- `POST /api/auth/login` — Authenticate with email/username and password
- `GET /api/auth/me` — Get current authenticated user (Protected)
- `POST /api/auth/logout` — Clear authentication cookie

### Rooms (`/api/rooms`, Protected)
- `POST /api/rooms` — Create a new room and generate a unique Room ID
- `GET /api/rooms` — Fetch user's rooms, dashboard statistics, and recent activity
- `GET /api/rooms/:roomId` — Fetch room details (authorized members only)
- `POST /api/rooms/join` — Join an existing active room by Room ID
- `PUT /api/rooms/:roomId` — Update room settings (host only)
- `POST /api/rooms/:roomId/leave` — Leave a room
- `DELETE /api/rooms/:roomId/participants/:userId` — Remove participant (host only)

### Projects (`/api/projects`, Protected)
- `POST /api/projects` — Save a new code project
- `GET /api/projects` — List projects owned by the logged-in user
- `GET /api/projects/:id` — Get a single saved project
- `PUT /api/projects/:id` — Update a saved project
- `DELETE /api/projects/:id` — Delete a saved project

### Code Execution (`/api/execute`, Protected)
- `POST /api/execute` — Execute `{ language, sourceCode, stdin }` via external sandbox API

### Chat (`/api/rooms/:roomId/messages`, Protected)
- `GET /api/rooms/:roomId/messages` — Retrieve room chat history
- `POST /api/rooms/:roomId/messages` — Post a new chat message

### User Profile (`/api/users`, Protected)
- `GET /api/users/profile` — Get profile, created/joined rooms, and saved projects
- `PUT /api/users/profile` — Update display name, bio, or default language
- `PUT /api/users/change-password` — Verify current password and update password

---

## 9. Installation Guide

### Prerequisites
- **Node.js** v18+ (tested on v24.18.0)
- **npm** v9+
- **MongoDB** Community Server (local) or **MongoDB Atlas** URI

### Install Dependencies
From the project root:
```bash
npm run install:all
```

---

## 10. Environment Configuration

Copy `.env.example` to `.env` in the project root:
```bash
cp .env.example .env
```

Required and optional variables:
- `PORT=5000`
- `SUPABASE_URL=https://your-project-ref.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_or_service_role_key`
- `JWT_SECRET=your_strong_random_secret_at_least_16_chars`
- `CLIENT_URL=http://localhost:5173`
- `PISTON_API_URL=https://emkc.org/api/v2/piston/execute`
- `PISTON_API_KEY=` *(optional if using a private/hosted Piston-compatible service)*
- `EXECUTION_FALLBACK_PROVIDER=auto` *(`auto` | `wandbox` | `judge0` | `none`)*

---

## 11. How to Start Frontend

```bash
npm run client
```
Runs the Vite development server at `http://localhost:5173`.

---

## 12. How to Start Backend

```bash
npm run server
```
Runs the Express + Socket.IO server at `http://localhost:5000`.

To run **both backend and frontend together** from the project root:
```bash
npm run dev
```

---

## 13. Supabase Database Connection

1. Open your Supabase project (`https://supabase.com/dashboard/project/kmuyokknwwqqbuqkrwyn/settings/api-keys`).
2. Copy the **Project URL** (`SUPABASE_URL`) and the server-side **Secret key** (`sb_secret_...` or `service_role` key) into `.env` as `SUPABASE_SERVICE_ROLE_KEY`.
3. The PostgreSQL schema migration is located in `supabase/migrations/20261207000000_init_codesync_schema.sql` (`users`, `rooms`, `room_participants`, `projects`, `messages` with RLS enabled and foreign-key indexes).

---

## 14. Code Execution Integration

CodeSync **never executes untrusted user code on the Node.js server**. All code execution requests go through `POST /api/execute` (`server/services/executionService.js`), which validates inputs with Zod, applies rate limiting (`executeLimiter`), and forwards execution to an external sandboxed runner:
1. Primary: Configured `PISTON_API_URL` (self-hosted Piston, whitelisted Piston, or Piston-compatible endpoint).
2. Automatic Fallback (`EXECUTION_FALLBACK_PROVIDER=auto`): Because `emkc.org`'s public Piston API requires whitelisting as of February 2026, `executionService.js` seamlessly falls back to **Wandbox** (`https://wandbox.org/api/compile.json`) and **Judge0 CE** (`https://ce.judge0.com`) when Piston returns an authorization or availability error, or reports `503 Service Unavailable` honestly if no external execution provider is reachable.

---

## 15. Real-Time Collaboration

1. When a user enters `/room/:roomId/editor`, the client establishes an authenticated Socket.IO connection and emits `join-room`.
2. The server maintains an authoritative `Y.Doc` (`yjs`) per active room, hydrated from MongoDB (`Room.currentCode`), and sends a binary state snapshot (`code-sync`).
3. Every local keystroke in Monaco generates an incremental CRDT update via `y-monaco` (`MonacoBinding`), emitted over `code-update`, merged cleanly on the server, and broadcast to all peers in the room.
4. Cursor positions and selections are shared via `y-protocols/awareness` (`awareness-update`), rendering per-user colored cursors and name tags in Monaco.
5. Disconnected sockets automatically trigger presence cleanup (`user-left`, `participant-offline`, `participant-update`) and flush the latest code state to MongoDB.

---

## 16. Future Scope

- Multi-file workspace tree and folder structure inside rooms.
- Voice/video WebRTC huddle integration alongside chat.
- Custom test-case runner and automated grading rubric for academic labs.
- Dockerized self-hosted Piston runner deployment blueprint.
