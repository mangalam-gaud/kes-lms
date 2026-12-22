<div id="top" align="center">

<br />

<img src="frontend/public/brand-crest.jpg" alt="KES Shroff College Crest" width="96" height="96" />

# KES Shroff College · LMS

### Digital Campus Portal · Kandivali West, Mumbai

*An editorial, installable Learning Management System uniting LiveKit & WebRTC classrooms, daily attendance registers, examinations, and a resilient multi-provider AI hub.*

<br />

<p>
  <a href="#-campus-portals"><img src="https://img.shields.io/badge/PORTALS-ADMIN%20%C2%B7%20FACULTY%20%C2%B7%20STUDENT-0D2B22?style=for-the-badge" alt="Role-Based Portals" /></a>
  <a href="#-live-classrooms"><img src="https://img.shields.io/badge/LIVE-LIVEKIT%20%2B%20WEBRTC-1C5C43?style=for-the-badge" alt="Live Classrooms" /></a>
  <a href="#-ai-round-robin-hub"><img src="https://img.shields.io/badge/AI%20HUB-20%2B%20PROVIDERS-6A1B29?style=for-the-badge" alt="AI Round-Robin Hub" /></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/LICENSE-MIT-B08035?style=for-the-badge" alt="MIT License" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-18-0D2B22?style=flat-square&logo=react&logoColor=D4A85A" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-0D2B22?style=flat-square&logo=typescript&logoColor=D4A85A" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-PWA-0D2B22?style=flat-square&logo=vite&logoColor=D4A85A" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-0D2B22?style=flat-square&logo=tailwind-css&logoColor=D4A85A" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-20-0D2B22?style=flat-square&logo=node.js&logoColor=D4A85A" alt="Node.js 20" />
  <img src="https://img.shields.io/badge/Express-0D2B22?style=flat-square&logo=express&logoColor=D4A85A" alt="Express" />
  <img src="https://img.shields.io/badge/Prisma-0D2B22?style=flat-square&logo=prisma&logoColor=D4A85A" alt="Prisma" />
  <img src="https://img.shields.io/badge/PostgreSQL-0D2B22?style=flat-square&logo=postgresql&logoColor=D4A85A" alt="PostgreSQL" />
</p>

<br />

**[`Visual Tour`](#-visual-tour)** &nbsp;·&nbsp;
**[`Portals`](#-campus-portals)** &nbsp;·&nbsp;
**[`Live Classrooms`](#-live-classrooms)** &nbsp;·&nbsp;
**[`AI Hub`](#-ai-round-robin-hub)** &nbsp;·&nbsp;
**[`Architecture`](#-architecture)** &nbsp;·&nbsp;
**[`Quick Start`](#-quick-start)**

<br />

<img src="frontend/src/assets/images/campus-courtyard.jpg" alt="K.E.S. Shroff College Limestone Courtyard" width="100%" />

</div>

---

## Overview

**KES Shroff LMS** is crafted around an **Oxford Library & Brass** editorial design system—warm linen paper (`#F6F2EA`), deep botanical pine (`#0D2B22`), antique brass (`#B08035`), **Newsreader** serif typography, **Instrument Sans**, and **IBM Plex Mono**. Built as an installable Progressive Web App (PWA), it serves desktop, tablet, and mobile seamlessly with matching light and late-night reading room dark themes.

<table>
  <tr>
    <td width="25%" align="center">
      <br />
      <h3>🏛️ 3 Portals</h3>
      <p>Strictly scoped desks for <b>Administration</b>, <b>Faculty</b>, and <b>Students</b>.</p>
      <br />
    </td>
    <td width="25%" align="center">
      <br />
      <h3>📹 Live Classrooms</h3>
      <p>Real-time video &amp; audio rooms powered by <b>LiveKit</b> with built-in <b>WebRTC</b> fallback.</p>
      <br />
    </td>
    <td width="25%" align="center">
      <br />
      <h3>🤖 20+ AI Providers</h3>
      <p>Dynamic round-robin key pool with auto-quarantine and SSRF guardrails.</p>
      <br />
    </td>
    <td width="25%" align="center">
      <br />
      <h3>🛡️ Hardened API</h3>
      <p>JWT refresh rotation, CSRF guards, Turnstile verification, and protected uploads.</p>
      <br />
    </td>
  </tr>
</table>

---

## 📸 Visual Tour

<table>
  <tr>
    <td width="50%" align="center">
      <img src="frontend/src/assets/images/library-desk.jpg" alt="Editorial Library Desk" width="100%" />
      <sub><b>Fig. 02 — Reading Desk</b> · Coursework, notes, and downloaded syllabi</sub>
    </td>
    <td width="50%" align="center">
      <img src="frontend/src/assets/images/seminar-hall.jpg" alt="Sunlit Seminar Room" width="100%" />
      <sub><b>Fig. 03 — Seminar Hall</b> · Live lectures, recordings, and daily attendance</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="frontend/src/assets/images/reading-room.jpg" alt="Undergraduate Reading Room" width="100%" />
      <sub><b>Fig. 04 — Study Hall</b> · Collaborative cohorts, timed exams, and academic tracking</sub>
    </td>
  </tr>
</table>

---

## 🎓 Campus Portals

<details open>
<summary><b>📘 Student Desk</b> — Daily schedule, registers, and exam preparation</summary>
<br />

| Area | Features |
| :--- | :--- |
| **Schedule & Live Rooms** | Weekly timetable, LiveKit/WebRTC classrooms, and lecture recordings |
| **Attendance** | Subject-wise tracking tied to the 75% eligibility norm |
| **Coursework** | Assignment briefs, file submissions, deadlines, and graded feedback |
| **Assessments** | Timed online examinations and published result transcripts |
| **Campus & AI** | Notices, downloadable resources, and integrated AI study chat |

</details>

<details>
<summary><b>🧑‍🏫 Faculty Desk</b> — Assigned cohorts, roll-call, and grading queue</summary>
<br />

| Area | Features |
| :--- | :--- |
| **Cohorts & Subjects** | Batches, chapters, topics, and learning outcomes |
| **Live Teaching** | Launch browser classrooms, manage participant mic/cam permissions |
| **Attendance Register** | Fast daily marking with automatic summary ratios |
| **Coursework & Exams** | Assignment publishing, grading workflows, and exam creation |
| **Knowledge & Notices** | Shared course documents (`.pdf`, `.doc`, `.ppt`, `.txt`, `.md`, `.csv`) and batch notices |

</details>

<details>
<summary><b>🏛️ Administration Desk</b> — Governance, diagnostics, and AI hub</summary>
<br />

| Area | Features |
| :--- | :--- |
| **Academic Registry** | Years, semesters, departments, programmes, batches, and subjects |
| **People & Access** | Onboarding, RBAC permissions, timetables, and holiday calendars |
| **LiveKit Diagnostics** | Real-time classroom node status, active room oversight, and monitoring |
| **AI Provider Hub** | Multi-key round-robin pool (1–20 slots), quarantine queue, and one-click recovery |
| **System Operations** | Health checks, storage, backups, mailer, and security logs |

</details>

---

## 📹 Live Classrooms

- **LiveKit Integration:** Token-gated rooms (`POST /api/v1/livekit/lectures/:id/token`), role-based publishing permissions (`ADMIN` / `TEACHER` / `STUDENT`), and HMAC-verified raw-body webhooks (`POST /api/v1/livekit/webhook`).
- **Built-in WebRTC Fallback:** Peer classroom room signaling over WebSocket (`backend/src/modules/classroom/ws.ts` + `WebRtcClassroom.tsx`) when LiveKit credentials are not configured.
- **Admin Oversight:** Dedicated `LiveRoomsManager.tsx` and `LiveKitDiagnosticsWidget.tsx` across Admin, Faculty, and Student live class screens.

---

## 🤖 AI Round-Robin Hub

```mermaid
sequenceDiagram
    autonumber
    participant User as Portal User
    participant API as KES LMS API
    participant Pool as Round-Robin Pool
    participant AI as Healthy AI Provider
    participant Q as Quarantine Queue

    User->>API: Prompt / Chat Request
    API->>Pool: Request Next Healthy Key
    Pool->>AI: Forward (HTTPS + SSRF Guard)
    alt 200 OK
        AI-->>API: Model Response
        API-->>User: Redacted & Safe Reply
    else 401 / 403 / 429 / Timeout
        AI-->>Pool: Error Status
        Pool->>Q: Auto-Quarantine Key
        Pool->>AI: Retry with Next Healthy Key
        AI-->>API: Model Response
        API-->>User: Uninterrupted Reply
    end
```

<details>
<summary><b>📋 Supported AI provider categories (20+ &amp; custom HTTPS)</b></summary>
<br />

| Category | Providers |
| :--- | :--- |
| **Frontier** | Google Gemini · OpenAI · Anthropic Claude · Mistral AI · DeepSeek · xAI (Grok) · Perplexity AI · Cohere |
| **Fast Inference** | NVIDIA NIM · Groq · Fireworks AI · Cerebras · SambaNova Cloud |
| **Open Weights** | Together AI · Hugging Face Inference · Alibaba Qwen |
| **Gateways & Enterprise** | OpenRouter · Azure OpenAI · Cloudflare Workers AI |
| **Self-Hosted & Custom** | Ollama (Local) · **Any Custom OpenAI-Compatible HTTPS Endpoint** |

</details>

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Client ["Client Layer"]
        U["Admin / Faculty / Student"]
        PWA["React 18 + Vite PWA"]
    end

    subgraph Core ["API & Real-Time Layer"]
        GW["Express API · JWT · CSRF · RBAC"]
        LK["LiveKit / WebRTC WS"]
    end

    subgraph Data ["Data & Cloud Services"]
        DB[("PostgreSQL · Prisma ORM")]
        S3[("Neon Object Storage")]
        AI{"AI Round-Robin Pool"}
    end

    U --> PWA --> GW
    PWA --> LK
    GW --> DB
    GW --> S3
    GW --> AI
```

---

## 🚀 Quick Start

```bash
# 1. Install dependencies (Node.js 20+)
npm install

# 2. Configure local environment variables
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Generate Prisma client & migrate database
cd backend
npx prisma generate
npx prisma migrate dev
cd ..

# 4. Run API (port 5000) & Web PWA (port 5173)
npm run dev
```

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start backend API and frontend PWA concurrently |
| `npm run build` | Production build for both workspaces |
| `npm run typecheck` | Run `tsc --noEmit` across backend and frontend |
| `npm run lint` | Run ESLint across both packages |
| `npm run test` | Execute backend Jest test suite |

---

<div align="center">

**KES Shroff College · Academic Portal** · Mumbai, India

<p>
  <a href="#top">⬆️ Back to Top</a> &nbsp;·&nbsp;
  <a href="https://github.com/mangalam-gaud/kes-lms/issues">Report Issue</a> &nbsp;·&nbsp;
  <a href="LICENSE.md">MIT License</a>
</p>

</div>
