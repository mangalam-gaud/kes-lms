<div align="center">

# 🎓 KES LMS v1.0

### K.E.S. Shroff College — Learning Management System

[![Built with TypeScript](https://img.shields.io/badge/Built%20with-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18.x-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7+-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE.md)

---

**A full-stack, production-ready Learning Management System**  
Built with Express, React, PostgreSQL, Redis, and TypeScript.  
Supports role-based access (Admin, Teacher, Student), real-time notifications, PWA offline capability, and AI integration.

</div>

---

## 📋 Table of Contents

- [🎯 Overview](#overview)
- [✨ Features](#features)
- [🏗️ Architecture](#architecture)
- [📂 Project Structure](#project-structure)
- [⚙️ Prerequisites](#prerequisites)
- [🚀 Quick Start (Development)](#quick-start-development)
- [🛠️ Configuration Reference](#configuration-reference)
- [📖 API Overview](#api-overview)
- [👥 User Roles](#user-roles)
- [📦 Modules](#modules)
- [🌐 PWA Features](#pwa-features)
- [🔒 Security](#security)
- [🧪 Testing](#testing)
- [📦 Production Build](#production-build)
- [🌍 Deployment](#deployment)
- [📊 Monitoring & Maintenance](#monitoring-maintenance)
- [🆘 Troubleshooting](#troubleshooting)
- [🤝 Contributing](#contributing)
- [📄 License](#license)

---

## 🎯 Overview

KES LMS is a web-based platform designed for **K.E.S. Shroff College** to manage academic operations digitally. It provides role-specific dashboards for administrators, teachers, and students, covering everything from attendance tracking and assignment submission to exam management and AI-powered content generation.

### Who Is This For?

| Role | What They Can Do |
|------|-----------------|
| **Administrators** | Manage institutes, users, backups, system settings, AI providers |
| **Teachers** | Take attendance, create assignments, grade submissions, manage course materials |
| **Students** | View attendance, submit assignments, take exams, access resources |

---

## ✨ Features

### Core Academic

- **Attendance Tracking** — Mark, view, and export attendance records with real-time sync
- **Assignment Management** — Create, submit, grade, and track assignments with file uploads
- **Exam System** — Create exams (MCQ, essay, mixed), auto-grade MCQs, manual grading for essays
- **Timetable** — Weekly schedule management with conflict detection

### Communication & Notifications

- **Push Notifications** — Web Push API for real-time alerts (PWA enabled)
- **In-App Notifications** — Bell icon with read/unread tracking
- **Email Notifications** — SMTP-based alerts for password resets, exam reminders, etc.
- **Event Bus** — Internal pub/sub system bridging to durable BullMQ queues with retry/backoff

### AI Integration

- **AI Provider Management** — Configure and switch between multiple AI providers (OpenAI, custom APIs)
- **Content Generation** — Generate quiz questions, summaries, and learning materials
- **Secure Key Storage** — AI API keys encrypted at rest using AES-256

### Administration

- **Institute Management** — Multi-institute support with hierarchical structure
- **User Management** — Create, edit, suspend, and role-assign users
- **Backup & Restore** — Automated daily/weekly/monthly backups with encryption
- **System Health** — Real-time monitoring dashboard (DB, Redis, disk, memory, uptime)
- **Audit Logging** — Track administrative actions and security events

### PWA & Offline

- **Progressive Web App** — Installable on desktop and mobile
- **Service Worker** — Custom SW with push, notificationclick, and sync event handlers
- **Offline Indicators** — Visual banners when connectivity changes
- **Resource Caching** — Static assets cached for offline access

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser)                        │
│  ┌─────────────────────┐  ┌──────────────────────────────────┐  │
│  │   React SPA (PWA)   │  │   Service Worker (sw.ts)         │  │
│  │   Vite + TypeScript │  │   Push / NotificationClick /     │  │
│  │   React Router v7   │  │   Sync / Cache                   │  │
│  └─────────┬───────────┘  └──────────┬───────────────────────┘  │
│            │                          │                          │
│            │        HTTPS / API       │                          │
└────────────┼──────────────────────────┼──────────────────────────┘
             │                          │
             ▼                          │
┌───────────────────────────────────────┴──────────────┐
│                    NGINX (Reverse Proxy)              │
│            Serves static files + proxies API          │
│            SSL termination / Rate limiting / Gzip     │
└───────────────────────┬──────────────────────────────┘
                        │
                        ▼
┌──────────────────────────────────────────────────────┐
│              EXPRESS BACKEND (Port 5000)              │
│  ┌────────────┐ ┌────────────┐ ┌──────────────────┐  │
│  │  Auth       │ │  Middleware│ │  Routes /         │  │
│  │  JWT/RBAC   │ │  CSRF/    │ │  Controllers      │  │
│  │  Sessions   │ │  Rate     │ │  (per module)     │  │
│  └────────────┘ │  Limit    │ └──────────────────┘  │
│                  └────────────┘                      │
│  ┌────────────────────────────────────────────────┐  │
│  │              Event Bus (EventEmitter)          │  │
│  │  → BullMQ Queue Bridge (email, notification)   │  │
│  └────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────┐  │
│  │              Workers (BullMQ)                   │  │
│  │  Email Worker → SMTP  │  Notification Worker   │  │
│  │  Recording Worker → ffmpeg                      │  │
│  └────────────────────────────────────────────────┘  │
└──────────┬──────────────────────────────┬───────────┘
           │                              │
           ▼                              ▼
┌───────────────────┐     ┌──────────────────────────┐
│   PostgreSQL 15+   │     │      Redis 7+            │
│   Primary Database │     │   Cache / BullMQ Queue   │
│   Prisma ORM       │     │   Session Store          │
└───────────────────┘     └──────────────────────────┘
```

### Data Flow

```
User Action → React UI → API Call (fetch) → Nginx → Express Backend
  → Middleware (Auth, CSRF, Rate Limit, Validation)
  → Route Handler → Controller → Service Layer
  → Prisma ORM → PostgreSQL
  → Event Emitted → Redis Queue → Worker → Side Effect
  → JSON Response → React State Update → UI Renders
```

---

## 📂 Project Structure

```
kes-lms/
├── backend/                          # Express API server
│   ├── src/
│   │   ├── config/                   # App configuration, env, logger
│   │   │   ├── env.ts                # Environment variable definitions
│   │   │   ├── logger.ts             # Winston logger setup
│   │   │   ├── app.ts                # Express app creation
│   │   │   └── database.ts           # Prisma client singleton
│   │   ├── middleware/               # Express middleware
│   │   │   ├── auth.ts               # JWT verification + role authorization
│   │   │   ├── csrf.ts               # CSRF token generation/validation
│   │   │   ├── rateLimiter.ts        # Rate limiting (express-rate-limit)
│   │   │   ├── validate.ts           # Request validation (zod)
│   │   │   ├── upload.ts             # File upload (multer + validation)
│   │   │   ├── errorHandler.ts       # Global error handler
│   │   │   └── asyncHandler.ts       # Async route wrapper
│   │   ├── modules/                  # Feature modules (domain-driven)
│   │   │   ├── auth/                 # Authentication & user sessions
│   │   │   ├── users/                # User management (CRUD)
│   │   │   ├── institute/            # Institute management
│   │   │   ├── student/              # Student profiles
│   │   │   ├── teacher/              # Teacher profiles
│   │   │   ├── course/               # Course management
│   │   │   ├── class/                # Class sections
│   │   │   ├── subject/              # Subjects
│   │   │   ├── attendance/           # Attendance tracking
│   │   │   ├── assignment/           # Assignment CRUD + submission
│   │   │   ├── exams/                # Exam creation + grading
│   │   │   ├── timetable/            # Schedule management
│   │   │   ├── recording/            # Recording management
│   │   │   ├── download/             # File downloads
│   │   │   ├── notification/         # In-app notifications
│   │   │   ├── backup/               # Backup & restore
│   │   │   ├── system/               # System health, metrics
│   │   │   ├── pwa/                  # VAPID keys, push subscriptions
│   │   │   └── resources/            # Learning resources
│   │   ├── workers/                  # BullMQ background workers
│   │   │   ├── email/                # Email sending worker
│   │   │   ├── notification/         # Notification dispatch worker
│   │   │   ├── recording/            # Video processing worker
│   │   │   └── registry.ts           # Event bus → queue bridge
│   │   ├── events/                   # Event definitions & emitter
│   │   ├── types/                    # TypeScript type definitions
│   │   ├── utils/                    # Utility functions
│   │   ├── validators/               # Zod schemas
│   │   ├── server.ts                 # Entry point (starts HTTP + workers)
│   │   └── app.ts                    # Express app factory
│   ├── prisma/
│   │   └── schema.prisma             # Database schema (PostgreSQL)
│   ├── tests/                        # Jest test suites
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                         # React SPA (Vite + TypeScript)
│   ├── src/
│   │   ├── components/               # Reusable UI components
│   │   │   ├── ui/                   # Base UI (Button, Input, Card, Modal...)
│   │   │   ├── layout/               # Layout wrappers (Sidebar, Header)
│   │   │   ├── UpdateBanner.tsx      # New version notification
│   │   │   └── OfflineIndicator.tsx  # Connectivity status banner
│   │   ├── pages/                    # Route-level pages
│   │   │   ├── admin/                # Admin dashboard pages
│   │   │   ├── teacher/              # Teacher dashboard pages
│   │   │   ├── student/              # Student dashboard pages
│   │   │   ├── auth/                 # Login, forgot password
│   │   │   └── shared/               # Shared pages (profile, settings)
│   │   ├── hooks/                    # Custom React hooks
│   │   ├── services/                 # API client functions
│   │   ├── stores/                   # State management (Zustand stores)
│   │   ├── utils/                    # Client utilities
│   │   ├── context/                  # React contexts (auth, theme)
│   │   ├── App.tsx                   # Root component with router
│   │   ├── main.tsx                  # Entry point + SW registration
│   │   └── sw.ts                     # Service Worker (injectManifest)
│   ├── public/
│   ├── index.html
│   ├── package.json
│   └── tsconfig.json
│
├── deploy/                           # Production deployment configs
│   ├── cloudflare.toml               # Cloudflare WAF/Turnstile config
│   ├── nginx/                        # Nginx site configs
│   ├── pm2/                          # PM2 ecosystem file
│   ├── systemd/                      # SystemD service unit
│   └── logrotate/                    # Log rotation config
│
├── scripts/                          # Automation scripts
│   ├── setup-server.sh               # Full server provisioning
│   ├── deploy.sh                     # Zero-downtime deployment
│   ├── backup.sh                     # Database + file backup
│   ├── restore.sh                    # Backup restoration
│   ├── health-check.sh               # System health verification
│   ├── monitor.sh                    # Real-time monitoring
│   ├── rollback.sh                   # Deployment rollback
│   ├── check-ssl.sh                  # SSL expiry check
│   └── security-hardening.sh         # Server hardening
│
├── .github/                          # CI/CD workflows, issue templates, Dependabot
├── .editorconfig                     # Editor settings (spaces, UTF-8, LF)
├── .nvmrc                            # Node.js version pinning (v20)
├── .prettierrc                       # Code formatting config
├── CHANGELOG.md                      # Version history
├── CODE_OF_CONDUCT.md                # Contributor Covenant
├── CONTRIBUTING.md                   # Contribution guidelines
├── deb-host.md                       # Hosting guide (Debian)
├── docker-compose.yml                # Dev infrastructure (PostgreSQL, Redis, MailHog)
├── docs/                             # Documentation
├── host.md                           # Hosting guide (Debian, superseded by deb-host.md)
├── LICENSE.md                        # MIT license
├── README.md                         # This file
├── SECURITY.md                       # Security policy & vulnerability reporting
├── win-host.md                       # Hosting guide (Windows)
└── AGENTS.md                         # AI agent context
```

---

## ⚙️ Prerequisites

| Dependency | Version | Purpose |
|------------|---------|---------|
| [Node.js](https://nodejs.org/) | 20.x | Runtime |
| [npm](https://www.npmjs.com/) | 10.x | Package manager |
| [PostgreSQL](https://www.postgresql.org/) | 15+ | Primary database |
| [Redis](https://redis.io/) | 7+ | Cache & job queues |
| [ffmpeg](https://ffmpeg.org/) | Latest | Video processing (recordings) |
| [Git](https://git-scm.com/) | Latest | Version control |

### Optional

| Tool | Purpose |
|------|---------|
| [npx web-push](https://www.npmjs.com/package/web-push) | Generate VAPID keys for push notifications |
| [pm2](https://pm2.keymetrics.io/) | Production process manager |

### Install Dependencies by Platform

<details>
<summary><b>🐧 Debian / Ubuntu</b></summary>

```bash
# Node.js 20 (via NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL 15+
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Redis 7+
sudo apt install -y redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Nginx
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Build tools (argon2, ffmpeg)
sudo apt install -y build-essential python3 ffmpeg

# PM2 (global)
sudo npm install -g pm2

# Verify
node -v   # v20.x
npm -v    # 10.x
psql --version
redis-server --version
nginx -v
```

</details>

<details>
<summary><b>🪟 Windows (PowerShell as Admin)</b></summary>

```powershell
# === winget (recommended — built into Windows 11 / Server 2025) ===
winget install OpenJS.NodeJS.LTS
winget install PostgreSQL.PostgreSQL.15
winget install Redis.Redis
winget install Nginx.Nginx
winget install ffmpeg

# === OR download manually ===
# Node.js 20: https://nodejs.org/dist/latest-v20.x/
# PostgreSQL 15+: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
# Redis 7+: https://github.com/microsoftarchive/redis/releases
# Nginx: https://nginx.org/en/download.html (extract to C:\nginx)

# === OR using Chocolatey ===
choco install nodejs-lts
choco install postgresql15 --params '/Password:your-strong-password'
choco install redis-64
choco install nginx
choco install ffmpeg

# Visual Studio Build Tools (required for argon2 native module):
# https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022
# Select "Desktop development with C++" workload

# PM2 & Windows Service
npm install -g pm2
npm install -g pm2-windows-service
pm2-service-install

# Verify
node -v
npm -v
psql --version
redis-cli --version
nginx -v
```

> **Note:** Install [Chocolatey](https://chocolatey.org/install) first if using choco commands.

</details>

---

## 🚀 Quick Start (Development)

### Step 1: Clone the Repository

```bash
git clone https://github.com/mangalam-gaud/kes-lms.git
cd kes-lms
```

### Step 2: Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in a separate terminal)
cd frontend
npm install
```

### Step 3: Configure Environment

Create `backend/.env`:

```env
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1
DATABASE_URL="postgresql://kes_lms:password@localhost:5432/kes_lms?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_ACCESS_SECRET=dev-access-secret-min-32-chars-long
JWT_REFRESH_SECRET=dev-refresh-secret-min-32-chars-long
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=noreply@your-domain.com
CORS_ORIGIN=http://localhost:5173
AI_ENCRYPTION_KEY=dev-encryption-key-32bytes!!
BACKUP_ENCRYPTION_KEY=dev-backup-key-32-bytes!!
COOKIE_SECRET=dev-cookie-secret-min-32-chars
UPLOAD_PATH=./uploads
RECORDING_PATH=./recordings
BACKUP_PATH=./backups
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@your-domain.com
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=/api/v1
```

### Step 4: Set Up Database

```bash
# Ensure PostgreSQL is running
cd backend

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# (Optional) Seed with sample data
npx prisma db seed
```

### Step 5: Start Redis

```bash
# Linux / WSL
sudo service redis-server start

# macOS
brew services start redis

# Windows — start Redis server manually or via Docker:
docker run -d -p 6379:6379 redis:7
```

### Step 6: Start Development Servers

```bash
# Terminal 1 — Backend (with auto-reload)
cd backend
npm run dev

# Terminal 2 — Frontend (with HMR)
cd frontend
npm run dev
```

### Step 7: Open in Browser

```
Frontend:  http://localhost:5173
Backend:   http://localhost:5000
Health:    http://localhost:5000/health
```

Default login credentials (if seeded):

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Teacher | `teacher` | `teacher123` |
| Student | `student` | `student123` |

---

## 🛠️ Configuration Reference

### Backend Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | Runtime mode |
| `PORT` | No | `5000` | Express listen port |
| `API_PREFIX` | No | `/api/v1` | API base path |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string |
| `REDIS_URL` | **Yes** | — | Redis connection string |
| `JWT_ACCESS_SECRET` | **Yes** | — | JWT signing secret (access token) |
| `JWT_REFRESH_SECRET` | **Yes** | — | JWT signing secret (refresh token) |
| `JWT_ACCESS_EXPIRY` | No | `15m` | Access token TTL |
| `JWT_REFRESH_EXPIRY` | No | `7d` | Refresh token TTL |
| `MAX_FAILED_LOGIN_ATTEMPTS` | No | `5` | Before account lockout |
| `ACCOUNT_LOCK_DURATION_MINUTES` | No | `30` | Lockout duration |
| `SMTP_HOST` | No | — | SMTP server hostname |
| `SMTP_PORT` | No | `587` | SMTP port |
| `SMTP_USER` | No | — | SMTP auth username |
| `SMTP_PASS` | No | — | SMTP auth password |
| `EMAIL_FROM` | No | — | From address for emails |
| `CORS_ORIGIN` | **Yes** | — | Allowed CORS origin(s) |
| `AI_ENCRYPTION_KEY` | **Yes** | — | AES-256 key for AI API keys |
| `MAX_SAVED_AI_PROVIDERS` | No | `5` | Max AI provider configs per user |
| `MAX_ACTIVE_AI_PROVIDERS` | No | `1` | Max simultaneously active |
| `UPLOAD_PATH` | No | `./uploads` | File upload directory |
| `MAX_FILE_SIZE` | No | `104857600` | Max upload size (100 MB) |
| `RECORDING_PATH` | No | `./recordings` | Recording storage directory |
| `BACKUP_PATH` | No | `./backups` | Backup storage directory |
| `BACKUP_ENCRYPTION_KEY` | **Yes** | — | AES-256 key for encrypted backups |
| `COOKIE_SECRET` | **Yes** | — | Cookie signing secret |
| `COOKIE_DOMAIN` | No | — | Cookie domain override |
| `VAPID_PUBLIC_KEY` | No | — | Web Push public key |
| `VAPID_PRIVATE_KEY` | No | — | Web Push private key |
| `VAPID_SUBJECT` | No | — | Web Push contact email |

### Frontend Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE_URL` | No | `/api/v1` | API base URL (proxy or absolute) |

---

## 📖 API Overview

> **Base URL:** `http://localhost:5000/api/v1` (dev) or `https://your-domain.com/api/v1` (prod)

### Authentication

```
POST   /api/v1/auth/login              # Login with username/password
POST   /api/v1/auth/logout             # Logout (invalidate tokens)
POST   /api/v1/auth/refresh            # Refresh access token
POST   /api/v1/auth/forgot-password    # Request password reset
POST   /api/v1/auth/reset-password     # Reset password with token
GET    /api/v1/auth/me                 # Get current user profile
```

### User Management (admin)

```
GET    /api/v1/users                   # List all users
GET    /api/v1/users/:id               # Get user details
POST   /api/v1/users                   # Create user
PUT    /api/v1/users/:id               # Update user
DELETE /api/v1/users/:id               # Delete user
```

### Attendance

```
GET    /api/v1/attendance              # List attendance records
POST   /api/v1/attendance              # Mark attendance
GET    /api/v1/attendance/:id          # Get attendance details
PUT    /api/v1/attendance/:id          # Update attendance record
DELETE /api/v1/attendance/:id          # Delete attendance record
```

### Assignments

```
GET    /api/v1/assignments             # List assignments
POST   /api/v1/assignments             # Create assignment
GET    /api/v1/assignments/:id         # Get assignment details
PUT    /api/v1/assignments/:id         # Update assignment
DELETE /api/v1/assignments/:id         # Delete assignment
POST   /api/v1/assignments/:id/submit # Submit assignment
```

### Exams

```
GET    /api/v1/exams                   # List exams
POST   /api/v1/exams                   # Create exam
GET    /api/v1/exams/:id               # Get exam details
PUT    /api/v1/exams/:id               # Update exam
DELETE /api/v1/exams/:id               # Delete exam
POST   /api/v1/exams/:id/start        # Start exam attempt
POST   /api/v1/exams/:id/submit       # Submit exam answers
POST   /api/v1/exams/:id/grade        # Grade exam (teacher)
```

### System

```
GET    /health                          # Basic health check
GET    /health/application              # Application health
GET    /health/database                 # Database connection health
GET    /api/v1/system/health            # Full system health (auth)
GET    /api/v1/system/metrics           # System metrics
GET    /api/v1/system/logs              # System logs
POST   /api/v1/system/backups           # Create backup
GET    /api/v1/system/backups           # List backups
POST   /api/v1/system/backups/:id/restore # Restore from backup
```

> **Full API documentation:** See [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)

---

## 👥 User Roles

### Administrator

Access to all system features including:
- User management (create, edit, suspend, delete)
- Institute configuration
- System health monitoring
- Backup & restore operations
- AI provider setup
- Audit log review

### Teacher

Academic management capabilities:
- Take attendance for assigned classes
- Create and manage assignments
- Create exams with auto/manual grading
- View and grade student submissions
- Upload learning resources
- View class schedules

### Student

Learning and participation:
- View personal attendance records
- Submit assignments with file uploads
- Take exams (MCQ auto-graded, essay manually graded)
- View timetable
- Access learning resources
- Receive notifications

---

## 📦 Modules

| Module | Description | Key Files |
|--------|-------------|-----------|
| **Auth** | JWT-based login, refresh, password reset, session management | `auth/routes.ts`, `auth/controller.ts`, `auth/service.ts` |
| **Users** | CRUD for user accounts, role assignment | `users/routes.ts` |
| **Institute** | Multi-institute hierarchy management | `institute/routes.ts` |
| **Attendance** | Mark, view, export attendance records | `attendance/routes.ts` |
| **Assignments** | Create, submit, grade assignments | `assignment/routes.ts` |
| **Exams** | Create exams, auto-grade MCQs, manual essay grading | `exams/routes.ts` |
| **Timetable** | Weekly schedule with conflict detection | `timetable/routes.ts` |
| **Notification** | In-app notifications (bell icon) | `notification/routes.ts` |
| **System** | Health, metrics, logs, backup/restore | `system/routes.ts` |
| **PWA** | Push subscriptions, VAPID key exposure | `pwa/routes.ts` |
| **Resources** | Learning material upload & access | `resources/routes.ts` |
| **Recording** | Lecture recording metadata & file management | `recording/routes.ts` |
| **Download** | File download with authorization | `download/routes.ts` |
| **Backup** | Database & encrypted file backups | `backup/routes.ts` |

---

## 🌐 PWA Features

KES LMS is a fully installable Progressive Web App:

- **Service Worker** (`src/sw.ts`) — Custom implementation using `injectManifest` mode
  - `push` event — Display push notifications
  - `notificationclick` — Navigate to relevant page
  - `sync` — Background sync for offline actions
- **Web Manifest** — Auto-generated by Vite PWA plugin
- **Offline Indicators** — `OfflineIndicator.tsx` shows connectivity status; auto-dismisses on reconnect
- **Update Banner** — `UpdateBanner.tsx` notifies users when a new version is available and prompts refresh
- **Push Notifications** — Web Push API via VAPID keys; subscribe/unsubscribe with backend persistence

### Service Worker Events

```typescript
// Push event: display notification when received
self.addEventListener('push', (event) => { ... });

// Notification click: open relevant page
self.addEventListener('notificationclick', (event) => { ... });

// Sync event: retry failed operations
self.addEventListener('sync', (event) => { ... });
```

### VAPID Key Setup

```bash
npx web-push generate-vapid-keys

# Paste output into backend/.env:
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:admin@your-domain.com
```

---

## 🔒 Security

### Authentication & Authorization

| Measure | Implementation |
|---------|---------------|
| Password Hashing | argon2id (memory-hard, OWASP recommended) |
| JWT Tokens | Signed with unique secrets; access (15m) + refresh (7d) rotation |
| Role-Based Access | `authorize('ADMIN','TEACHER','STUDENT')` middleware on routes |
| Account Lockout | 5 failed attempts → 30-minute lock |
| Session Management | Max 3 concurrent sessions per user |
| CSRF Protection | Double-submit cookie pattern on state-changing requests |
| Rate Limiting | express-rate-limit on auth endpoints (brute-force mitigation) |

### Data Protection

| Measure | Implementation |
|---------|---------------|
| AI API Keys | AES-256-GCM encrypted at rest |
| Backups | AES-256 encrypted before storage |
| Passwords | Never stored in plaintext (argon2id hash only) |
| File Uploads | Extension + MIME validation; blocked script types |
| CORS | Strict origin whitelist via `CORS_ORIGIN` env var |

### Transport Security

- **Production:** HTTPS enforced (Cloudflare Full Strict or Let's Encrypt)
- **Development:** Localhost only
- **Helmet.js:** Security headers (CSP, HSTS, X-Frame-Options, etc.)

### Security Headers (Helmet)

```
Content-Security-Policy: default-src 'self'; script-src 'self'; ...
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

> **Full security assessment:** [`docs/SECURITY_ASSESSMENT.md`](docs/SECURITY_ASSESSMENT.md)

---

## 🧪 Testing

### Test Suites (Jest)

```bash
# Run all tests
cd backend
npm test

# Run with coverage
npx jest --coverage

# Watch mode
npx jest --watch

# Specific test file
npx jest tests/auth.test.ts
```

### Test Coverage

| Suite | Tests | What It Covers |
|-------|-------|----------------|
| Auth | 5 | Login, register, refresh, logout, forgot-password |
| Institute | 3 | Create, list, get institute |
| Student | 3 | Create, list, get student profile |
| Attendance | 5 | Mark, list, get, update, delete attendance |
| Assignments | 6 | Create, get, list, update, delete, submit |
| Exams | 2 | Create, grade exam |
| System | 1 | Health endpoint |

**Total:** 7 suites, 25 tests — all passing.

### Manual Testing

Use the provided Postman collection or the test script:

```bash
# Run automated smoke tests
bash scripts/health-check.sh
```

---

## 📦 Production Build

### Backend

```bash
cd backend
npm run build     # Compiles TypeScript → dist/
```

Output: `backend/dist/server.js`

### Frontend

```bash
cd frontend
npm run build     # Vite builds to dist/ with PWA
```

Output: `frontend/dist/` (static files served by Nginx)

---

## 🌍 Deployment

### Quick Deploy (Automated)

```bash
# On a fresh Debian/Ubuntu server:
bash scripts/setup-server.sh
```

This script installs all dependencies, configures PostgreSQL/Redis/Nginx, clones the repo, builds, and starts the application.

### Manual Deploy (Step-by-Step)

Choose your platform guide:

| Platform | Guide | Length |
|----------|-------|--------|
| 🐧 Debian / Ubuntu | [`deb-host.md`](deb-host.md) | Full Debian hosting guide (Nginx, PM2, SystemD, SSL, backups) |
| 🪟 Windows Server / Win 11 | [`win-host.md`](win-host.md) | Full Windows hosting guide (Nginx/IIS, PM2 service, Task Scheduler) |

Both guides cover every step: server prep → dependencies → build → reverse proxy → SSL → monitoring.

### Deployment Overview

```
1. Provision server (Debian 12 / Ubuntu 22.04)
2. Install Node.js 20, PostgreSQL 15+, Redis 7+, Nginx, ffmpeg
3. Clone repository
4. Install dependencies (backend + frontend)
5. Generate secrets (openssl rand -hex 64)
6. Configure .env files
7. Generate Prisma client + run migrations
8. Build backend + frontend
9. Configure Nginx (reverse proxy + SSL)
10. Start with PM2 (process manager)
11. Set up cron jobs (backups, cert renewal)
12. Verify health checks
```

### Deployment Architecture

```
Internet → Cloudflare (Full Strict SSL) → Nginx (origin certs)
  ├── Static files: /frontend/dist/ (served directly)
  └── API proxy: /api/v1/* → localhost:5000
```

### Docker

This project is designed for **bare-metal deployment**. No Docker/Kubernetes support is provided.

---

## 📊 Monitoring & Maintenance

### Built-in Monitoring

| Command | Description |
|---------|-------------|
| `bash scripts/health-check.sh` | Verify all services are running |
| `bash scripts/monitor.sh` | Real-time metrics (3 rounds) |
| `GET /api/v1/system/health` | Full system health (JWT required) |
| `GET /api/v1/system/metrics` | Performance metrics |

### PM2 Monitoring

```bash
pm2 status               # Process list
pm2 monit                # Real-time CPU/memory per process
pm2 logs                 # Stream logs
```

### Logs

| Log | Location |
|-----|----------|
| Backend app | `/opt/kes-lms/logs/app.log` |
| Backend errors | `/opt/kes-lms/logs/error.log` |
| Nginx access | `/var/log/nginx/kes-lms-access.log` |
| Nginx error | `/var/log/nginx/kes-lms-error.log` |
| PostgreSQL | `/var/log/postgresql/postgresql-15-main.log` |

### Backup Schedule

| Frequency | When | What |
|-----------|------|------|
| Daily | 2:00 AM | Database dump + encrypted file backup |
| Weekly | Sunday 3:00 AM | Full backup (retained 4 weeks) |
| Monthly | 1st 4:00 AM | Monthly archive (retained 12 months) |

---

## 🆘 Troubleshooting

### Common Issues

| Symptom | Likely Cause | Solution |
|---------|-------------|----------|
| `ECONNREFUSED :5432` | PostgreSQL not running | `sudo systemctl start postgresql` |
| `ECONNREFUSED :6379` | Redis not running | `sudo systemctl start redis-server` |
| 502 Bad Gateway | Backend not running | `pm2 start kes-lms-backend` |
| 403 Forbidden | Missing/invalid JWT | Re-login; check token expiry |
| 403 All Roles | Auth middleware role casing | Ensure routes use `authorize('ADMIN')` (uppercase) |
| CSRF token missing | No cookie set | Login again to receive new CSRF token |
| Push notifications fail | VAPID keys not set | Generate keys: `npx web-push generate-vapid-keys` |
| File upload fails | Disk full or perms | `df -h`; `chown deploy:deploy uploads/` |
| PWA won't install | Not HTTPS | Deploy with SSL or use localhost |
| Email not sending | SMTP misconfigured | Check SMTP_HOST/PORT/USER/PASS in .env |
| Tests fail with auth | Test env missing vars | Ensure `JWT_TEST_SECRET` is set in test env |

### Checking Service Status

```bash
# All services
pm2 status
sudo systemctl status postgresql
sudo systemctl status redis-server
sudo systemctl status nginx

# Comprehensive
bash scripts/health-check.sh
```

> **Detailed troubleshooting:** [`docs/Troubleshooting.md`](docs/Troubleshooting.md)  
> **Hosting guide:** [`host.md`](host.md)

---

## 🤝 Contributing

### Development Workflow

1. **Branch**: Create a feature branch from `main`
2. **Code**: Follow existing patterns (see [Project Structure](#-project-structure))
3. **TypeScript**: Both layers must compile with zero errors
   ```bash
   cd backend && npx tsc --noEmit
   cd frontend && npx tsc --noEmit
   ```
4. **Lint**: Run linter before committing
5. **Test**: Ensure all 25 tests pass
   ```bash
   cd backend && npm test
   ```
6. **Commit**: Write descriptive commit messages
7. **PR**: Open pull request against `main`

### Coding Conventions

- **TypeScript** — Strict mode; avoid `any`; prefer interfaces over types for objects
- **Express** — Domain-driven module structure (`module/routes.ts`, `module/controller.ts`, `module/service.ts`)
- **React** — Functional components with hooks; Zustand for state; `fetch` for API calls
- **Validation** — Zod schemas on all API inputs
- **Error Handling** — Custom `AppError` class with status codes; global error handler middleware
- **No comments in code** — Let the code speak for itself; use meaningful names

### Required Checks Before PR

```bash
# 1. TypeScript check (backend)
cd backend && npx tsc --noEmit

# 2. TypeScript check (frontend)
cd frontend && npx tsc --noEmit

# 3. Run all tests
cd backend && npm test

# 4. Build backend
cd backend && npm run build

# 5. Build frontend
cd frontend && npm run build
```

---

## 📄 License

MIT License — see [LICENSE.md](LICENSE.md) for details.

---

<div align="center">

### Built with ❤️ for K.E.S. Shroff College

**Version 1.0.0** — July 2026

[📖 View Full Documentation](docs/) · [🐛 Report Bug](https://github.com/mangalam-gaud/kes-lms/issues) · [✨ Request Feature](https://github.com/mangalam-gaud/kes-lms/issues)

</div>
