# KES LMS — AI Agent Context

## Project
KES Learning Management System — full-stack education platform.

## Stack
- **Backend**: Node.js 20, Express, TypeScript, Prisma (PostgreSQL), BullMQ (Redis), JWT
- **Frontend**: React 18, TypeScript, Vite, PWA (injectManifest via workbox-webpack-plugin), Tailwind
- **Deploy**: Ubuntu/Debian 12 bare-metal, Nginx, PM2, Cloudflare (Full Strict SSL, Turnstile, WAF)

## Project Structure
```
kes-lms/
├── backend/           # Express API server (port 5000)
│   ├── prisma/        # Schema + migrations
│   └── src/
│       ├── config/    # env.ts (requireEnv), jwt.ts, redis.ts
│       ├── middleware/ # auth.ts, validate.ts, errorHandler.ts
│       ├── modules/   # attendance, auth, download, lecture, notification,
│       │              # payment, recording, student, teacher, user, pwa
│       └── workers/   # BullMQ workers (email, lecture, notification, recording, cleanup)
├── frontend/          # React SPA (port 5173 dev → port 80 prod)
│   └── src/
│       ├── components/ # UpdateBanner, OfflineIndicator, ErrorBoundary, LoadingScreen
│       ├── hooks/      # useAuth, useApi, useRole, usePWA
│       ├── layouts/    # AdminLayout, AuthLayout, MainLayout
│       └── pages/      # admin/, auth/, attendance/, lecture/, payment/
├── deploy/            # Nginx, PM2, SystemD, logrotate configs
├── deploy/cloudflare.toml  # Cloudflare WAF/Turnstile config reference
├── docs/              # Architecture, API, SRS, reports
└── scripts/           # setup-server.sh, health-check.sh, seed.ts
```

## Conventions
- **Roles**: `ADMIN`, `TEACHER`, `STUDENT` (UPPERCASE in JWT + DB)
- **Commits**: Conventional Commits (feat:, fix:, docs:, chore:)
- **Lint**: ESLint (backend JSON, frontend CJS) + Prettier
- **Type-check**: `tsc --noEmit` (both packages) — must pass before PR merge
- **Env**: `requireEnv()` helper crashes at startup if any required var is missing

## Key Patterns
- **Auth**: JWT access (15min) + refresh (7d) tokens; res.locals.user set by auth middleware
- **Roles passed to authorize() as variadic args**: `authorize('ADMIN', 'TEACHER')`
- **Queue**: in-memory EventEmitter → BullMQ queues via workers/registry.ts
- **PWA**: injectManifest mode; `src/sw.ts` handles push/notificationclick/sync
- **DB**: Prisma ORM with PostgreSQL; `npx prisma generate` after schema changes
- **Uploads**: stored in `/var/www/kes-lms/uploads`, served via Nginx alias

## Common Commands
```bash
npm run dev          # Start both backend + frontend in dev mode
npm run build        # Production build (both layers)
npm run lint         # ESLint check both packages
cd backend && npx prisma generate  # Regenerate Prisma client
```

## Critical Info
- **VAPID keys** in .env are placeholders — generate real ones: `npx web-push generate-vapid-keys`
- **DB migration** requires PostgreSQL running: `npx prisma migrate dev`
- **Health check**: `GET /api/v1/health` returns DB + Redis + queue status
- **All .sh scripts are Linux-only** (Windows users see win-host.md)
- **9 high-severity defects remain tracked** in docs/DEFECT_REPORT.md — none are release blockers individually
