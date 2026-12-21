<div align="center">

<img src="frontend/public/logo.svg" alt="KES LMS Logo" width="64" height="64" />

# KES LMS

**Digital Campus Portal for K.E.S. Shroff College**

A modern, installable web platform uniting academic workflows, role-based workspaces, and flexible AI integrations in one responsive experience.

[![React](https://img.shields.io/badge/Frontend-React%2018-0E1F3D?style=for-the-badge&logo=react&logoColor=E5C97B)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-1D4ED8?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Runtime-Node.js%2020-0D7A5F?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![PWA](https://img.shields.io/badge/App-Installable%20PWA-9A7426?style=for-the-badge)](https://web.dev/explore/progressive-web-apps)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569?style=for-the-badge)](LICENSE.md)

[Overview](#overview) · [Portals](#campus-portals) · [Highlights](#key-highlights) · [AI Hub](#ai-provider-hub) · [Quick Start](#getting-started) · [Architecture](#architecture-at-a-glance)

</div>

---

## Overview

**KES LMS** replaces scattered spreadsheets, links, and paper registers with a single academic portal designed for desktop, tablet, and mobile browsers. It installs directly onto phones and laptops as a lightweight Progressive Web App (PWA) for fast launch and smoother daily access.

| At a Glance | Details |
| :--- | :--- |
| **Audience** | Administrators, Faculty, and Enrolled Students |
| **Experience** | Responsive across mobile, tablet, and desktop |
| **Installable** | Works as a standalone PWA with offline shell caching |
| **Extensible AI** | Bring-your-own-key hub supporting 20+ providers & custom endpoints |

---

## Campus Portals

Explore what each workspace provides:

<details open>
<summary><b>Students</b> — Daily learning & exam workspace</summary>

- Personalized schedule and upcoming classes
- Subject-wise attendance overview and alerts
- Assignment briefs, submissions, and feedback
- Online assessments and academic results history
- Campus notices and downloadable study materials

</details>

<details>
<summary><b>Faculty</b> — Focused teaching & batch desk</summary>

- Assigned batches, subjects, and teaching schedule
- Streamlined daily attendance marking and summaries
- Coursework publishing and submission grading
- Exam management and resource sharing
- Class announcements and academic reporting

</details>

<details>
<summary><b>Administration</b> — Institutional oversight console</summary>

- Academic programs, departments, batches, and user access
- Campus-wide attendance and performance insights
- Centralized notices and communication controls
- Configurable AI Provider Hub with health checks
- High-level operational health and data management

</details>

---

## Key Highlights

- **Mobile-first & responsive** — Smooth cards, adaptive navigation, and touch-friendly tables from compact phones to wide monitors.
- **Fast initial load** — Route-level code splitting, compressed WebP media, and non-blocking typography keep first visits snappy.
- **Installable Web App (PWA)** — Guided install dialog for iOS, Android, and desktop with update notifications and connectivity awareness.
- **Role-scoped access** — Every workspace stays strictly isolated to its verified academic role.

---

## AI Provider Hub

Administrators can connect, test, prioritize, and rotate API keys across **20 popular providers** or plug in any **custom OpenAI-compatible endpoint**:

<details>
<summary><b>Browse supported providers (click to expand)</b></summary>

| Category | Providers |
| :--- | :--- |
| **Frontier** | Google Gemini, OpenAI, Anthropic Claude, Mistral AI, DeepSeek, xAI (Grok), Perplexity AI, Cohere |
| **Fast Inference** | NVIDIA NIM, Groq, Fireworks AI, Cerebras, SambaNova Cloud |
| **Open Weights** | Together AI, Hugging Face Inference, Alibaba Qwen |
| **Gateways & Enterprise** | OpenRouter, Azure OpenAI, Cloudflare Workers AI |
| **Self-Hosted & Custom** | Ollama (Local) + **Other / Custom Provider** |

> Built-in search, category filters, and model quick-picks make switching providers effortless. Keys are managed server-side and never exposed to browsers.

</details>

---

## Architecture at a Glance

```mermaid
flowchart LR
    U[Student / Faculty / Admin] --> W[Responsive React PWA]
    W --> A[Application API Layer]
    A --> D[(Managed PostgreSQL)]
    A --> I[External AI Providers]
    A --> M[Media & Notifications]
```

> Internal routing, security configuration, environment templates, and deployment runbooks are maintained privately outside this public overview.

---

## Getting Started

> For authorized contributors and institutional maintainers only. Obtain environment values from your deployment administrator before running locally.

<details>
<summary><b>Show local setup steps</b></summary>

1. **Install dependencies** from the project root using Node.js 20+.
2. **Configure environment files** for both the web app and API service using your private institutional credentials.
3. **Prepare the database** schema and start the development servers via the workspace scripts.

</details>

<details>
<summary><b>Core technology stack</b></summary>

- **Web App:** React 18, TypeScript, Vite, Tailwind CSS, PWA
- **API Service:** Node.js 20, Express, TypeScript, Prisma ORM
- **Database:** PostgreSQL
- **Optional Integrations:** External video conferencing (LiveKit / Jitsi / Meet), Redis queues, object storage (R2 / S3), SMTP mail

</details>

---

## Roadmap & Notes

- **Live classrooms:** External conferencing integration (e.g., LiveKit or Jitsi Meet) is recommended for real-time audio/video at scale.
- **Background jobs:** Heavy notifications, reports, and media processing belong in dedicated server workers for peak exam/class traffic.
- **Security & disclosures:** Do not commit credentials, API keys, or private deployment details. See [SECURITY.md](SECURITY.md) for responsible reporting.

---

## License

Released under the [MIT License](LICENSE.md).

<div align="center">

**KES LMS · K.E.S. Shroff College, Mumbai**

[Report an Issue](https://github.com/mangalam-gaud/kes-lms/issues) · [Security Policy](SECURITY.md)

</div>
