# Changelog

All notable changes to KES LMS will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — 2026-07-07

### Added

#### Academic Modules
- Attendance tracking with mark, view, export, and real-time sync
- Assignment management with file upload, submission, and grading
- Exam system supporting MCQ (auto-graded), essay (manual), and mixed formats
- Timetable with weekly schedule management and conflict detection

#### User Management & Authentication
- JWT-based authentication with access (15m) and refresh (7d) token rotation
- Role-based access control (Admin, Teacher, Student) with granular `authorize()` middleware
- Account lockout after 5 failed login attempts (30-minute duration)
- Max 3 concurrent sessions per user
- Password reset flow with email notification
- User CRUD for administrators

#### Communication & Notifications
- Web Push API notifications (PWA-enabled)
- In-app notification bell with read/unread tracking
- SMTP email alerts for password resets, exam reminders
- Internal event bus bridged to durable BullMQ queues with retry/backoff

#### AI Integration
- AI provider management (multiple providers, activate/deactivate)
- Content generation (quiz questions, summaries, learning materials)
- AES-256-GCM encrypted storage of AI API keys

#### Administration & System
- Multi-institute support with hierarchical structure
- Backup & restore with AES-256 encryption
- Automated backup schedule (daily/weekly/monthly) with configurable retention
- System health dashboard (DB, Redis, disk, memory, uptime)
- Audit logging for administrative actions

#### PWA & Offline
- Installable Progressive Web App (desktop + mobile)
- Custom service worker with push, notificationclick, and sync event handlers
- Offline connectivity indicators with auto-dismiss
- New version update banner with refresh prompt
- Static asset caching via Vite PWA plugin (injectManifest mode)

#### Security
- Password hashing with argon2id (OWASP recommended)
- CSRF double-submit cookie protection on state-changing requests
- Rate limiting on auth endpoints (brute-force mitigation)
- Helmet.js security headers (CSP, HSTS, X-Frame-Options)
- Cookie signing with `cookie-parser`
- File upload validation (extension + MIME type, script blocklist)
- Environment secrets hardened with `requireEnv()` production crash

#### Infrastructure
- Nginx reverse proxy configuration with SSL termination
- PM2 process management with auto-restart and memory limits
- SystemD service unit as PM2 fallback
- Log rotation via logrotate
- Automated deployment, rollback, and server setup scripts
- Production readiness verification scripts (health check, monitoring, SSL check)

### Fixed

- **Critical: Authorization bypass** — `authorize('admin')` (lowercase) in attendance, download, and recording routes returned 403 for all users; changed to `authorize('ADMIN')` to match JWT payload casing
- **Critical: Dead workers** — BullMQ workers (email, notification, recording) never started because `server.ts` didn't import the worker registry
- **Critical: Dead event bus** — 12 event types emitted into void with no listeners; added `workers/registry.ts` bridging events to queues
- **Critical: Command injection** — Recording worker used `execSync` with unsanitized file paths; switched to `spawnSync` with argument arrays
- **Critical: Empty modules removed** — 8 unused placeholder directories cleaned up (`student/`, `admin/`, `analytics/`, `backup/`, `discussion/`, `mailer/`, `notice/`, `notification/`)
- **Critical: Stale vite.config.js** — Generated file overrode TypeScript config and forced `generateSW` mode; removed in favor of `injectManifest`
- UI: UpdateBanner Dismiss button had no `onClick` handler; now functional
- UI: OfflineIndicator "Back online" banner never auto-dismissed; now hides after 3 seconds
- UI: BackupsPage error handling was silent (empty `catch {}`); now shows error toast
- UI: BackupsPage restore endpoint URL was wrong (`/restore` instead of `/backups/:id/restore`); fixed

### Security Hardening

- JWT secrets, AI encryption key, backup encryption key, cookie secret switched from defaults to `requireEnv()` (crash in production if unset)
- CSP enabled in Helmet configuration
- `cookieParser(env.cookieSecret)` with secret instead of no secret

### Documentation

- `README.md` — Comprehensive project overview with architecture diagram, quick start, API reference, security, deployment, and contributing guide
- `host.md` — Complete Debian-based hosting guide (16 sections, 670 lines)
- `docs/STATIC_ANALYSIS_REPORT.md` — Build results, dead code analysis, fixes
- `docs/SECURITY_ASSESSMENT.md` — 22-security finding audit with remediation
- `docs/API_DOCUMENTATION.md` — Full REST API reference (100+ endpoints)
- `docs/PRODUCTION_READINESS.md` — Release checklist and launch requirements
- `docs/RELEASE_NOTES.md` — Version 1.0.0 release notes
- `docs/DEFECT_REPORT.md` — 65-defect ledger (21 fixed, 44 tracked)
- `docs/PERFORMANCE_REPORT.md` — Bundle analysis and code-level optimization
- `docs/UAT_REPORT.md` — User acceptance test scenarios and results
- `docs/DEPLOYMENT.md` — Production deployment instructions
- `docs/BACKUP_RECOVERY.md` — Backup/restore/DR procedures
- `docs/TROUBLESHOOTING.md` — Common issue resolution guide

[1.0.0]: https://github.com/mangalam-gaud/kes-lms/releases/tag/v1.0.0
