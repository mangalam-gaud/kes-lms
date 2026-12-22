<div id="top" align="center">

<br />

<img src="frontend/public/logo.svg" alt="KES LMS Crest" width="84" height="84" />

# KES LMS

### Digital Campus Portal · K.E.S. Shroff College, Mumbai

*A fast, installable Learning Management System uniting academic workflows, role-based portals, and a resilient multi-provider AI hub.*

<br />

<p>
  <a href="#-campus-portals"><img src="https://img.shields.io/badge/PORTALS-ADMIN%20%C2%B7%20FACULTY%20%C2%B7%20STUDENT-0E1F3D?style=for-the-badge" alt="Role-Based Portals" /></a>
  <a href="#-ai-round-robin-hub"><img src="https://img.shields.io/badge/AI%20HUB-20%2B%20PROVIDERS-1D4ED8?style=for-the-badge" alt="AI Round-Robin Hub" /></a>
  <a href="#-visual-tour"><img src="https://img.shields.io/badge/APP-INSTALLABLE%20PWA-0D7A5F?style=for-the-badge" alt="Installable PWA" /></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/LICENSE-MIT-C9A24B?style=for-the-badge" alt="MIT License" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-PWA-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20" />
  <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

<br />

**[`Visual Tour`](#-visual-tour)** &nbsp;·&nbsp;
**[`Portals`](#-campus-portals)** &nbsp;·&nbsp;
**[`AI Hub`](#-ai-round-robin-hub)** &nbsp;·&nbsp;
**[`Architecture`](#-architecture)** &nbsp;·&nbsp;
**[`Modules`](#-platform-modules)** &nbsp;·&nbsp;
**[`Quick Start`](#-quick-start)**

<br />

<img src="frontend/src/assets/images/campus_hero_architecture_1797770208617.webp" alt="K.E.S. Shroff College Digital Campus" width="100%" />

</div>

---

## Overview

**KES LMS** brings lectures, timetables, attendance, coursework, exams, institutional communication, and AI-assisted workflows into one cohesive platform across desktop, tablet, and mobile. Built as a Progressive Web App (PWA), it installs directly to home screens and laptops with smart update notifications and offline-aware UX.

<table>
  <tr>
    <td width="25%" align="center">
      <br />
      <h3>🏛️ 3 Portals</h3>
      <p>Dedicated, strictly scoped experiences for <b>Admins</b>, <b>Faculty</b>, and <b>Students</b>.</p>
      <br />
    </td>
    <td width="25%" align="center">
      <br />
      <h3>🤖 20+ AI Providers</h3>
      <p>Dynamic round-robin key pool with automatic failover and error quarantine.</p>
      <br />
    </td>
    <td width="25%" align="center">
      <br />
      <h3>⚡ Installable PWA</h3>
      <p>Lazy-loaded routes, compressed WebP media, and native-like offline awareness.</p>
      <br />
    </td>
    <td width="25%" align="center">
      <br />
      <h3>🛡️ Hardened API</h3>
      <p>JWT access/refresh auth, RBAC guards, encrypted keys, and strict validation.</p>
      <br />
    </td>
  </tr>
</table>

---

## 📸 Visual Tour

<table>
  <tr>
    <td width="50%" align="center">
      <img src="frontend/src/assets/images/campus_library_hall_1797770208260.webp" alt="Library Hall" width="100%" />
      <sub><b>Digital Library & Study Resources</b> — Centralized materials, chapters, and downloads</sub>
    </td>
    <td width="50%" align="center">
      <img src="frontend/src/assets/images/campus_lecture_studio_1797770207629.webp" alt="Lecture Studio" width="100%" />
      <sub><b>Live Lectures & Recordings</b> — Structured sessions with seamless playback</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="frontend/src/assets/images/professor_seminar_teaching_1797770975064.webp" alt="Faculty Seminar" width="100%" />
      <sub><b>Faculty Teaching Desk</b> — Attendance registers, evaluations, and knowledge hubs</sub>
    </td>
    <td width="50%" align="center">
      <img src="frontend/src/assets/images/students_library_collab_1797770975242.webp" alt="Student Collaboration" width="100%" />
      <sub><b>Student Workspace</b> — Timetables, assignments, exams, and AI study chat</sub>
    </td>
  </tr>
</table>

---

## 🎓 Campus Portals

> Click any portal below to expand its capabilities.

<details open>
<summary><b>📘 Student Portal</b> — Focused daily study, attendance & exam desk</summary>
<br />

| Area | Features |
| :--- | :--- |
| **Schedule & Classes** | Weekly timetable, live lecture access, and session recordings |
| **Attendance** | Subject-wise tracking with clear percentage breakdowns and threshold alerts |
| **Coursework** | Assignment briefs, file submissions, deadlines, and graded feedback |
| **Assessments** | Online examinations and results history |
| **Communication** | Campus notices, holiday calendar, and downloadable study resources |
| **AI Assistance** | Integrated AI chat workspace backed by the institutional round-robin pool |

</details>

<details>
<summary><b>🧑‍🏫 Faculty Portal</b> — Streamlined teaching, attendance & batch operations</summary>
<br />

| Area | Features |
| :--- | :--- |
| **Batches & Subjects** | Assigned classes, chapters, topics, and learning outcomes |
| **Attendance Register** | Fast daily marking with automatic class summaries |
| **Assignments & Exams** | Publishing, submission tracking, grading, and unit exam management |
| **Knowledge & Resources** | Shared course documents (`.pdf`, `.doc`, `.ppt`, `.txt`, `.md`, `.csv`) |
| **Announcements** | Targeted batch notifications and academic reports |

</details>

<details>
<summary><b>🏛️ Administration Portal</b> — Institutional governance & AI hub console</summary>
<br />

| Area | Features |
| :--- | :--- |
| **Academic Structure** | Academic years, semesters, departments, courses, batches, and subjects |
| **People & Access** | Student/faculty onboarding, role-based access control, and timetables |
| **Insights & Broadcasts** | Campus-wide attendance health, dashboards, and centralized notices |
| **AI Provider Hub** | Multi-key round-robin pool (1–20 slots), quarantine queue, and one-click recovery |
| **System Oversight** | Health checks, storage management, and configuration oversight |

</details>

---

## 🤖 AI Round-Robin Hub

Zero single-key downtime. Manage multiple AI providers and multiple labeled API keys per provider with automated failover, quarantine, and built-in security guardrails.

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
    Pool->>AI: Forward (HTTPS + Guardrails)
    alt 200 OK
        AI-->>API: Model Response
        API-->>User: Redacted & Safe Reply
    else 401 / 403 / 429 / Timeout
        AI-->>Pool: Error Status
        Pool->>Q: Auto-Quarantine Key
        Pool->>AI: Seamless Retry with Next Key
        AI-->>API: Model Response
        API-->>User: Uninterrupted Reply
    end
```

| Capability | Details |
| :--- | :--- |
| **20+ Providers + Custom** | Searchable catalog with category filters, model quick-picks, and custom HTTPS endpoints |
| **Dynamic Round-Robin** | Rotates across **1–20** active keys simultaneously |
| **Multi-Key per Provider** | Up to **10** uniquely labeled keys per provider (e.g. `Gemini 1`, `Gemini 2`) |
| **Auto-Quarantine** | Automatically removes keys hitting `401`, `403`, `429`, timeouts, or network errors |
| **One-Click Recovery** | Inspect failure reasons, rotate/replace keys, or restore straight back into rotation |
| **Guardrails** | SSRF & HTTPS checks, encrypted storage at rest, masked UI keys, rate limits, and output redaction |

<details>
<summary><b>📋 View all supported AI provider categories</b></summary>
<br />

| Category | Supported Providers |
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

    subgraph Core ["API & Security Layer"]
        GW["Express API · JWT · RBAC"]
        W["Background Queues & Workers"]
    end

    subgraph Data ["Data & Cloud Services"]
        DB[("PostgreSQL · Prisma ORM")]
        S3[("Neon Object Storage")]
        AI{"AI Round-Robin Pool"}
    end

    U --> PWA --> GW
    GW --> DB
    GW --> S3
    GW --> W
    GW --> AI
```

---

## 🧩 Platform Modules

<details>
<summary><b>🗂️ Explore all 29 backend modules & workspace structure</b></summary>
<br />

**Backend Modules (`backend/src/modules/`)**

| Domain | Modules |
| :--- | :--- |
| **Identity & Access** | `auth` · `teacher` · `students` · `institute` |
| **Academic Structure** | `academic-years` · `semesters` · `departments` · `courses` · `batch` · `subjects` · `chapters` · `topics` · `learning-outcomes` |
| **Teaching & Learning** | `timetable` · `lecture` · `recording` · `attendance` · `assignment` · `exam` · `holiday` |
| **Content & Files** | `resource` · `upload` · `download` |
| **AI & Comms** | `ai` · `chat` · `communication` |
| **Platform** | `dashboard` · `pwa` · `system` |

**Repository Structure**

```text
kes-lms/
├── backend/              # Express + TypeScript API, Prisma schema & workers
├── frontend/             # React 18 + Vite + Tailwind CSS installable PWA
├── deploy/               # Nginx, PM2, SystemD, Logrotate & Cloudflare configs
├── scripts/              # Deployment, backup, health-check & hardening scripts
├── neon.ts               # Neon Object Storage & branch configuration
├── docker-compose.yml    # Container orchestration template
└── package.json          # Monorepo workspaces & unified scripts
```

</details>

---

## 🚀 Quick Start

> For authorized maintainers and developers. Keep secrets and `.env` files strictly out of version control.

<details open>
<summary><b>1. Install & configure environment</b></summary>
<br />

```bash
# Install workspace dependencies (Node.js 20+)
npm install

# Copy environment templates
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

> Configure your PostgreSQL `DATABASE_URL`, JWT secrets, VAPID keys (`npx web-push generate-vapid-keys`), and optional Neon Object Storage credentials in your local `.env` files.

</details>

<details>
<summary><b>2. Initialize database & run locally</b></summary>
<br />

```bash
# Generate Prisma client & apply migrations
cd backend
npx prisma generate
npx prisma migrate dev
cd ..

# Start both API (port 5000) and Web PWA (port 5173)
npm run dev
```

</details>

<details>
<summary><b>3. Available workspace scripts</b></summary>
<br />

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start backend API and frontend PWA concurrently in watch mode |
| `npm run build` | Build production bundles for both workspaces |
| `npm run typecheck` | Run `tsc --noEmit` across backend and frontend |
| `npm run lint` | Run ESLint checks across both packages |
| `npm run test` | Execute backend test suite |

</details>

---

## 🤝 License

Distributed under the **MIT License** — see [`LICENSE.md`](LICENSE.md).

---

<div align="center">

<img src="frontend/src/assets/images/campus_courtyard_detail_1797770206877.webp" alt="K.E.S. Shroff College Courtyard" width="100%" />

<br />
<br />

**KES LMS** · Built for **K.E.S. Shroff College, Mumbai**

<p>
  <a href="#top">⬆️ Back to Top</a> &nbsp;·&nbsp;
  <a href="https://github.com/mangalam-gaud/kes-lms/issues">Report Issue</a> &nbsp;·&nbsp;
  <a href="LICENSE.md">MIT License</a>
</p>

</div>
