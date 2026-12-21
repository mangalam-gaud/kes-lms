<div align="center">

<img src="frontend/public/logo.svg" alt="KES LMS" width="72" height="72" />

# KES LMS

### Digital Campus Portal · K.E.S. Shroff College

A fast, installable Learning Management System uniting academic workflows, role-based portals, and a resilient multi-provider AI hub.

<p>
  <a href="#campus-portals"><img src="https://img.shields.io/badge/Portals-Admin%20%C2%B7%20Faculty%20%C2%B7%20Student-0E1F3D?style=for-the-badge" alt="Portals" /></a>
  <a href="#ai-round-robin-hub"><img src="https://img.shields.io/badge/AI%20Hub-20%2B%20Providers%20%26%20Failover-1D4ED8?style=for-the-badge" alt="AI Hub" /></a>
  <a href="#highlights"><img src="https://img.shields.io/badge/App-Installable%20PWA-0D7A5F?style=for-the-badge" alt="PWA" /></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/License-MIT-9A7426?style=for-the-badge" alt="MIT License" /></a>
</p>

<p>
  <a href="#overview">Overview</a> &nbsp;·&nbsp;
  <a href="#campus-portals">Portals</a> &nbsp;·&nbsp;
  <a href="#ai-round-robin-hub">AI Hub</a> &nbsp;·&nbsp;
  <a href="#highlights">Highlights</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a>
</p>

</div>

---

## Overview

**KES LMS** brings lectures, timetables, attendance, coursework, exams, and institutional communication into one clean workspace across desktop, tablet, and mobile devices. It installs natively to phones and laptops as a Progressive Web App (PWA) for rapid daily access.

| Capability | Summary |
| :--- | :--- |
| **Role-Based Portals** | Dedicated experiences strictly scoped to Administrators, Faculty, and Students |
| **Installable PWA** | Home-screen and desktop installation with smart update prompts and offline awareness |
| **AI Round-Robin Pool** | 20+ supported AI providers + Custom, multi-key rotation (1–20 slots), auto-quarantine & guardrails |
| **Mobile-First UI** | Responsive cards, adaptive navigation, and touch-friendly tables at every viewport width |

---

## Campus Portals

Click any role to explore its workspace:

<details open>
<summary><b>Students</b> — Focused daily study & exam desk</summary>

- Weekly timetable, class schedule, and session recordings
- Subject-wise attendance tracking with early threshold alerts
- Assignment briefs, submissions, and graded feedback
- Online examinations and results history
- Campus notices and downloadable study materials

</details>

<details>
<summary><b>Faculty</b> — Streamlined teaching & batch operations</summary>

- Assigned batches, subjects, and today's class overview
- Fast daily attendance registers and automatic summaries
- Assignment publishing, submission tracking, and evaluation
- Unit exam management and shared course resources
- Targeted class announcements and academic reports

</details>

<details>
<summary><b>Administration</b> — Institutional governance console</summary>

- Programs, departments, batches, timetables, and access management
- Campus-wide attendance and academic health insights
- Centralized notice broadcasting
- Multi-provider AI Hub with live round-robin queue & error quarantine
- High-level system status and data oversight

</details>

---

## AI Round-Robin Hub

Manage multiple AI providers and multiple API keys per provider with built-in failover and safety controls — no single-key downtime.

| Feature | How It Works |
| :--- | :--- |
| **20+ Providers + Custom** | Searchable catalog with category filters and model quick-picks, plus any custom HTTPS endpoint |
| **Dynamic Round-Robin** | Supports **1 to 20** active keys simultaneously — rotates only across the keys you provide |
| **Multi-Key per Provider** | Add up to **10** uniquely labeled keys per provider (e.g., `Gemini 1`, `Gemini 2`) via single or batch entry |
| **Error / Expired Queue** | Keys hitting `401`, `403`, `429`, timeouts, or network errors are automatically removed from rotation and quarantined |
| **One-Click Recovery** | Inspect failure reasons, replace/rotate keys, or retry failed keys to restore them straight back into rotation |
| **Built-In Guardrails** | HTTPS & SSRF checks, encrypted key storage, masked UI keys, per-key rate limits, prompt checks, and output redaction |

<details>
<summary><b>View supported AI providers</b></summary>

| Category | Providers |
| :--- | :--- |
| **Frontier** | Google Gemini, OpenAI, Anthropic Claude, Mistral AI, DeepSeek, xAI (Grok), Perplexity AI, Cohere |
| **Fast Inference** | NVIDIA NIM, Groq, Fireworks AI, Cerebras, SambaNova Cloud |
| **Open Weights** | Together AI, Hugging Face Inference, Alibaba Qwen |
| **Gateways & Enterprise** | OpenRouter, Azure OpenAI, Cloudflare Workers AI |
| **Self-Hosted & Custom** | Ollama (Local) + **Other / Custom Provider** |

</details>

---

## Highlights

<details open>
<summary><b>Performance & Engineering</b></summary>

- Route-level lazy loading and vendor chunk splitting for fast landing page startup
- Compressed WebP media with aspect-ratio-matched responsive framing
- Non-blocking font loading and clean TypeScript builds across both web and API layers
- Strictly sanitized repository with zero committed secrets, logs, or stale reports

</details>

<details>
<summary><b>Security Posture</b></summary>

- Encrypted API key storage at rest with masked-only responses in the UI
- Strict role-based authorization on all protected routes
- Responsible disclosure guidelines documented in [`SECURITY.md`](SECURITY.md)

</details>

---

## Architecture

```mermaid
flowchart LR
    U[Admin / Faculty / Student] --> W[Responsive React PWA]
    W --> A[API Gateway & Guardrails]
    A --> D[(PostgreSQL)]
    A --> R{AI Round-Robin Pool}
    R -->|Healthy Keys: 1-20| P[AI Providers]
    R -->|401 / 403 / 429 / Timeout| Q[Error / Expired Queue]
```

> Private deployment runbooks, environment values, and internal configurations are kept outside this public repository overview.

---

## Quick Start

> Intended for authorized maintainers. Obtain private environment values from your administrator before running locally.

<details>
<summary><b>Local development outline</b></summary>

1. Use **Node.js 20+** and install dependencies from the workspace root.
2. Provide private environment configuration for both the web app and API service.
3. Apply the database schema and start the development servers using the workspace scripts.

</details>

<details>
<summary><b>Technology stack</b></summary>

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18 · TypeScript · Vite · Tailwind CSS · PWA |
| **Backend** | Node.js 20 · Express · TypeScript · Prisma ORM |
| **Database** | PostgreSQL |
| **Recommended Add-ons** | LiveKit or Jitsi Meet (live video) · Redis / `pg-boss` (workers) · S3 / R2 (object storage) |

</details>

---

<div align="center">

**MIT License** · See [`LICENSE.md`](LICENSE.md) for details

**KES LMS — K.E.S. Shroff College, Mumbai**

<p>
  <a href="https://github.com/mangalam-gaud/kes-lms/issues">Report Issue</a> &nbsp;·&nbsp;
  <a href="SECURITY.md">Security Policy</a>
</p>

</div>
